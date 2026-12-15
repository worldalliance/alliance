import { subDays } from "date-fns";
import request from "supertest";
import type { Repository } from "typeorm";
import {
  ActionEvent,
  ActionStatus,
} from "../src/actions/entities/action-event.entity";
import { Action } from "../src/actions/entities/action.entity";
import { ProjectTask } from "../src/actions/entities/project-task.entity";
import { Project } from "../src/actions/entities/project.entity";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";

describe("Project tasks (e2e)", () => {
  let ctx: TestContext;
  let actionRepo: Repository<Action>;
  let eventRepo: Repository<ActionEvent>;
  let projectRepo: Repository<Project>;
  let taskRepo: Repository<ProjectTask>;

  const server = () => ctx.app.getHttpServer();
  const asAdmin = (req: request.Test) =>
    req.set("Authorization", `Bearer ${ctx.adminAccessToken}`);
  const asMember = (req: request.Test) =>
    req.set("Authorization", `Bearer ${ctx.accessToken}`);

  const createAction = async (name: string, launchedDaysAgo = 1) => {
    const action = await actionRepo.save({ name, category: [], body: "Body" });
    await eventRepo.save({
      title: "Members taking action",
      description: "",
      newStatus: ActionStatus.MemberAction,
      date: subDays(new Date(), launchedDaysAgo),
      action,
    });
    return action;
  };

  const assign = (actionId: number, projectId: number | null) =>
    asAdmin(request(server()).put(`/projects/actions/${actionId}`))
      .send({ projectId })
      .expect(200);

  const moveToTask = (actionId: number, taskId: number | null) =>
    asAdmin(request(server()).put(`/projects/actions/${actionId}/task`)).send({
      taskId,
    });

  const tasksOf = async (projectId: number) =>
    (await asAdmin(request(server()).get(`/projects/${projectId}`)).expect(200))
      .body.tasks as { id: number; name: string; actionIds: number[] }[];

  beforeAll(async () => {
    ctx = await createTestApp([]);
    actionRepo = ctx.dataSource.getRepository(Action);
    eventRepo = ctx.dataSource.getRepository(ActionEvent);
    projectRepo = ctx.dataSource.getRepository(Project);
    taskRepo = ctx.dataSource.getRepository(ProjectTask);
  });

  afterEach(async () => {
    await actionRepo.query(
      `UPDATE action SET "projectId" = NULL, "projectTaskId" = NULL`,
    );
    await projectRepo.query("DELETE FROM project");
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  it("gives an action its own task when it joins a project, and drops it when it leaves", async () => {
    const project = await projectRepo.save({ name: "Water" });
    const action = await createAction("Optionally test your water");

    await assign(action.id, project.id);
    const [task] = await tasksOf(project.id);
    expect(task).toEqual({
      id: expect.any(Number),
      name: "Test your water",
      actionIds: [action.id],
    });

    await assign(action.id, project.id);
    expect(await tasksOf(project.id)).toEqual([task]);

    await assign(action.id, null);
    expect(await tasksOf(project.id)).toEqual([]);
    expect(await taskRepo.findOneBy({ id: task.id })).toBeNull();
  });

  it("gives a quick-created project action its own task", async () => {
    const project = await projectRepo.save({ name: "Quick" });
    const created = await asAdmin(
      request(server()).post(`/projects/${project.id}/actions`),
    )
      .send({ name: "Do the thing", shortDescription: "" })
      .expect(201);
    expect(created.body.projectTask).toEqual({
      id: expect.any(Number),
      name: "Do the thing",
    });
    expect(await tasksOf(project.id)).toEqual([
      {
        id: created.body.projectTask.id,
        name: "Do the thing",
        actionIds: [created.body.id],
      },
    ]);
  });

  it("groups variants into one task, splits them again, and renames a task", async () => {
    const project = await projectRepo.save({ name: "Pact" });
    const a = await createAction("Invite a company");
    const b = await createAction("Invite a company");
    await assign(a.id, project.id);
    await assign(b.id, project.id);
    const [taskA, taskB] = await tasksOf(project.id);

    const moved = await moveToTask(b.id, taskA.id).expect(200);
    expect(moved.body.tasks).toEqual([
      { id: taskA.id, name: taskA.name, actionIds: [a.id, b.id] },
    ]);
    expect(
      moved.body.steps.map((s: { projectTaskId: number }) => s.projectTaskId),
    ).toEqual([taskA.id, taskA.id]);
    expect(await taskRepo.findOneBy({ id: taskB.id })).toBeNull();

    await moveToTask(b.id, null).expect(200);
    expect((await tasksOf(project.id)).map((t) => t.actionIds)).toEqual([
      [a.id],
      [b.id],
    ]);

    const renamed = await asAdmin(
      request(server()).patch(`/projects/tasks/${taskA.id}`),
    )
      .send({ name: "  Invite companies  " })
      .expect(200);
    expect(renamed.body).toEqual({
      id: taskA.id,
      name: "Invite companies",
      actionIds: [a.id],
    });
  });

  it("refuses moving an action into another project's task, a missing task, or by a member", async () => {
    const one = await projectRepo.save({ name: "One" });
    const two = await projectRepo.save({ name: "Two" });
    const a = await createAction("A");
    const b = await createAction("B");
    const loose = await createAction("Loose");
    await assign(a.id, one.id);
    await assign(b.id, two.id);
    const [taskB] = await tasksOf(two.id);

    await moveToTask(a.id, taskB.id).expect(400);
    await moveToTask(a.id, 999999).expect(404);
    await moveToTask(loose.id, taskB.id).expect(400);
    await asMember(request(server()).put(`/projects/actions/${a.id}/task`))
      .send({ taskId: null })
      .expect(401);
  });

  it("deletes a project's tasks with it", async () => {
    const project = await projectRepo.save({ name: "Gone" });
    const action = await createAction("Leaves");
    await assign(action.id, project.id);
    const [task] = await tasksOf(project.id);

    await asAdmin(request(server()).delete(`/projects/${project.id}`)).expect(
      200,
    );
    expect(await taskRepo.findOneBy({ id: task.id })).toBeNull();
    expect(
      (await actionRepo.findOneByOrFail({ id: action.id })).projectTaskId,
    ).toBeNull();
  });

  describe("project page", () => {
    it("shows staff one task per group, opened on the URL's task", async () => {
      const project = await projectRepo.save({
        name: "Food",
        summary: "Feed people",
      });
      const plan = await createAction("Make a plan", 10);
      const optionalPlan = await createAction("Optionally make a plan", 10);
      const donate = await createAction("Donate food", 3);
      for (const action of [plan, optionalPlan, donate]) {
        await assign(action.id, project.id);
      }
      const [planTask] = await tasksOf(project.id);
      await moveToTask(optionalPlan.id, planTask.id).expect(200);

      const page = await asAdmin(
        request(server()).get(`/actions/${optionalPlan.id}/project-page`),
      ).expect(200);

      expect(page.body.projectLayout).toBe(true);
      expect(page.body.content.header).toEqual({
        id: project.id,
        name: "Food",
        summary: "Feed people",
        image: null,
      });
      expect(
        page.body.content.tasks.map(
          (task: { id: number; actionIds: number[] }) => ({
            id: task.id,
            actionIds: task.actionIds,
          }),
        ),
      ).toEqual([
        { id: planTask.id, actionIds: [plan.id, optionalPlan.id] },
        { id: expect.any(Number), actionIds: [donate.id] },
      ]);
      expect([plan.id, optionalPlan.id]).toContain(page.body.openAction.id);
      expect(page.body.content.tasks[0].action.id).toBe(
        page.body.openAction.id,
      );
    });

    it("gives members and signed-out visitors the action page as before while the switch is off", async () => {
      const project = await projectRepo.save({ name: "Members" });
      const action = await createAction("Public task");
      await assign(action.id, project.id);

      for (const req of [
        asMember(request(server()).get(`/actions/${action.id}/project-page`)),
        request(server()).get(`/actions/${action.id}/project-page`),
      ]) {
        const page = await req.expect(200);
        expect(page.body.projectLayout).toBe(false);
        expect(page.body.openAction.id).toBe(action.id);
        expect(page.body.content).toBeUndefined();
      }
    });

    it("renders an action in no project as a one-task page headed by the action", async () => {
      const action = await createAction("Standalone");
      const page = await asAdmin(
        request(server()).get(`/actions/${action.id}/project-page`),
      ).expect(200);
      expect(page.body.content.header).toMatchObject({
        id: null,
        name: "Standalone",
      });
      expect(page.body.content.tasks).toEqual([
        expect.objectContaining({ id: null, actionIds: [action.id] }),
      ]);
    });

    it("404s an action whose page doesn't open", async () => {
      await request(server()).get(`/actions/999999/project-page`).expect(404);
    });
  });
});

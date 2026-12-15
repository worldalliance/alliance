import { ActionSuite } from "src/actions/entities/action-suite.entity";
import { Action } from "src/actions/entities/action.entity";
import { ReminderGroup } from "src/actions/entities/reminder-group.entity";
import { withoutArchivedTasks } from "./action-event-recipient.service";

describe("withoutArchivedTasks", () => {
  const groupWith = (emailSubject: string) =>
    Object.assign(new ReminderGroup(), {
      emailSubject,
      emailMessage: "Body",
      actionSuite: Object.assign(new ActionSuite(), {
        actions: [
          Object.assign(new Action(), { id: 1, archived: true }),
          Object.assign(new Action(), { id: 2, archived: false }),
        ],
      }),
    });
  const taskIds = (group: ReminderGroup) =>
    withoutArchivedTasks(group)?.actionSuite?.actions?.map(({ id }) => id);

  it("takes an archived task out of an ordinary reminder", () => {
    expect(taskIds(groupWith("Your tasks"))).toEqual([2]);
  });

  it("keeps an archived task in a missed-suite notice", () => {
    expect(taskIds(groupWith("#{missedactioncontext}"))).toEqual([1, 2]);
  });
});

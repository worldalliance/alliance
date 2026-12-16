import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import {
  ContractEvent,
  ContractEventType,
} from "src/user/entities/contract-event.entity";
import { ContractAnalyticsService } from "./contract-analytics.service";

const signedAt = new Date("2026-03-01T12:00:00Z");

const sameInstantEvents = [
  {
    id: 2,
    date: signedAt,
    type: ContractEventType.SUSPENDED,
    user: { id: 7 },
  },
  { id: 1, date: signedAt, type: ContractEventType.SIGNED, user: { id: 7 } },
];

const serviceWith = async () =>
  (
    await Test.createTestingModule({
      providers: [
        ContractAnalyticsService,
        {
          provide: getRepositoryToken(ContractEvent),
          useValue: { find: jest.fn(async () => sameInstantEvents) },
        },
        {
          provide: getRepositoryToken(ActionActivity),
          useValue: {
            createQueryBuilder: () => {
              const qb = {
                select: () => qb,
                addSelect: () => qb,
                where: () => qb,
                andWhere: () => qb,
                groupBy: () => qb,
                getRawMany: async () => [],
              };
              return qb;
            },
          },
        },
      ],
    })
      .useMocker(() => ({}))
      .compile()
  ).get(ContractAnalyticsService);

describe("ContractAnalyticsService", () => {
  it("counts a member suspended at the instant they signed as churned", async () => {
    const service = await serviceWith();

    const [point] = await service.getContractStatusHistory(
      "2026-03-01",
      "2026-03-01",
    );

    expect(point).toMatchObject({
      activeCount: 0,
      churnedCount: 1,
      totalEverSigned: 1,
    });
  });

  it("samples a member suspended at the instant they signed", async () => {
    const service = await serviceWith();

    expect(await service.getTimeToChurnSamples()).toEqual([0]);
  });

  it("reports unbounded retention for the sign range", async () => {
    const service = await serviceWith();

    const cohort = await service.getContractRetention({
      startDate: "2026-03-01",
      endDate: "2026-03-01",
      now: new Date("2026-03-05T12:00:00Z"),
    });

    expect(cohort.cohortSize).toBe(1);
    expect(cohort.points[0]).toMatchObject({
      day: 0,
      retainedCount: 0,
      rate: 0,
    });
  });

  it("refuses a sign date that is not a calendar day", async () => {
    const service = await serviceWith();

    await expect(
      service.getContractRetention({
        startDate: "2026-02-31",
        endDate: "2026-03-01",
      }),
    ).rejects.toThrow("startDate and endDate must be calendar dates");
  });

  it("refuses an end date before the start date", async () => {
    const service = await serviceWith();

    await expect(
      service.getContractRetention({
        startDate: "2026-03-02",
        endDate: "2026-03-01",
      }),
    ).rejects.toThrow("endDate must be on or after startDate");
  });
});

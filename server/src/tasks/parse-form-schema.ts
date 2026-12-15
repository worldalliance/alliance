import {
  formSchema,
  type FormSchema,
} from "@alliance/common/forms/form-schema";
import {
  type FormSchemaValidationError,
  validateFormSchema,
} from "@alliance/common/forms/form-schema-validate";
import { R, type Result } from "@alliance/common/result";
import { issuePath } from "@alliance/common/zod-issues";
import { BadRequestException } from "@nestjs/common";
import { isEqual } from "es-toolkit";
import type { Repository } from "typeorm";
import { type Form, loadedFormSnapshot } from "./entities/form.entity";
import { formSchemaOf } from "./form-snapshot-schema";
import { loadFormulaSourceForms } from "./formula-source-forms";

type ParseFormSchemaParams = {
  formRepository: Repository<Form>;
  schema: unknown;
  /** The form being saved, or undefined for a new one. */
  formId: number | undefined;
};

async function validateFormSchemaInput(
  params: ParseFormSchemaParams,
): Promise<Result<FormSchema, FormSchemaValidationError[]>> {
  const parsed = formSchema.safeParse(params.schema);
  if (!parsed.success) {
    return R.failure(
      parsed.error.issues.map((issue) => ({
        blockId: issuePath(issue),
        message: issue.message,
      })),
    );
  }
  const errors = [
    ...validateFormSchema(parsed.data, {
      formId: params.formId,
      sourceForms: await loadFormulaSourceForms({
        formRepository: params.formRepository,
        schema: parsed.data,
      }),
    }),
    ...(await rowListSourceErrors({ ...params, schema: parsed.data })),
  ];
  if (errors.length > 0) {
    return R.failure(errors);
  }
  return R.success(parsed.data);
}

/** Row keys only match when both lists identify rows by the same key fields. */
async function rowListSourceErrors(params: {
  formRepository: Repository<Form>;
  schema: FormSchema;
  formId: number | undefined;
}): Promise<FormSchemaValidationError[]> {
  const list = params.schema.rowList;
  const sourceFormId = list?.sourceFormId;
  if (list === undefined || sourceFormId === undefined) return [];
  const fail = (message: string) => [{ blockId: "rowList", message }];
  if (sourceFormId === params.formId) {
    return fail("The row list can't reuse its own form's rows");
  }
  const source = await params.formRepository.findOne({
    where: { id: sourceFormId },
    relations: { formSnapshot: true },
  });
  if (!source) return fail(`Form ${sourceFormId} doesn't exist`);
  const sourceList = formSchemaOf(loadedFormSnapshot(source)).rowList;
  if (!sourceList) return fail(`Form ${sourceFormId} has no row list`);
  return isEqual(sourceList.keyFields, list.keyFields)
    ? []
    : fail(
        `Form ${sourceFormId} identifies rows by ${sourceList.keyFields.join(", ")}, so this list must use the same fields`,
      );
}

export async function parseFormSchemaOrThrow(
  params: ParseFormSchemaParams,
): Promise<FormSchema> {
  const validated = await validateFormSchemaInput(params);
  if (!validated.ok) {
    throw new BadRequestException({
      message: "Invalid form schema",
      errors: validated.error,
    });
  }
  return validated.value;
}

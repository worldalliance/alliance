import { BadRequestException, ValidationPipe } from "@nestjs/common";
import { describe, expect, it } from "bun:test";
import { VALIDATION_PIPE_OPTIONS } from "src/utils/validation-pipe-options";
import { ForgotPasswordDto } from "./forgotpassword.dto";
import { SignUpDto } from "./sign-up.dto";
import { ReviewSignInDto, SignInDto, TokenMode } from "./signin.dto";

const pipe = new ValidationPipe(VALIDATION_PIPE_OPTIONS);

const cases = [
  {
    metatype: SignInDto,
    body: { mode: TokenMode.Cookie, password: "example-password" },
  },
  { metatype: ReviewSignInDto, body: { password: "example-password" } },
  {
    metatype: SignUpDto,
    body: {
      name: "Example",
      password: "example-password",
      mode: TokenMode.Cookie,
      timeZone: null,
    },
  },
  { metatype: ForgotPasswordDto, body: {} },
];

describe.each(cases)("$metatype.name email", ({ metatype, body }) => {
  it.each([[123], [true], [{}], [["member@example.com"]], [null], [undefined]])(
    "rejects %p as a bad request",
    async (email) => {
      await expect(
        pipe.transform({ ...body, email }, { type: "body", metatype }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it("trims a string", async () => {
    await expect(
      pipe.transform(
        { ...body, email: " member@example.com " },
        { type: "body", metatype },
      ),
    ).resolves.toMatchObject({ email: "member@example.com" });
  });
});

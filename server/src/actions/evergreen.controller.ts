import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { AdminGuard } from "src/auth/guards/admin.guard";
import type { JwtRequest } from "src/auth/tokens";
import { ActionAvailabilityService } from "./action-availability.service";
import { AdminActionDto } from "./dto/admin-action.dto";
import {
  NewMemberSequenceDto,
  UpdateActionAvailabilityDto,
  UpdateNewMemberSequenceDto,
} from "./dto/new-member-sequence.dto";
import { NewMemberSequenceService } from "./new-member-sequence.service";

@Controller("actions")
export class ActionAvailabilityController {
  constructor(private readonly availability: ActionAvailabilityService) {}

  @Put(":id/availability")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: AdminActionDto })
  async setAdmin(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: UpdateActionAvailabilityDto,
    @Request() req: JwtRequest,
  ): Promise<AdminActionDto> {
    return new AdminActionDto(
      await this.availability.setAvailability({
        actionId: id,
        availability: body.availability,
        userId: req.user.sub,
      }),
    );
  }

  @Post(":id/relaunch")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: AdminActionDto })
  async relaunchAdmin(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<AdminActionDto> {
    return new AdminActionDto(
      await this.availability.relaunch({
        actionId: id,
        userId: req.user.sub,
        now: new Date(),
      }),
    );
  }
}

@Controller("new-member-sequence")
export class NewMemberSequenceController {
  constructor(private readonly sequence: NewMemberSequenceService) {}

  @Get()
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: NewMemberSequenceDto })
  async findAdmin(): Promise<NewMemberSequenceDto> {
    return new NewMemberSequenceDto(await this.sequence.find());
  }

  @Put()
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: NewMemberSequenceDto })
  async updateAdmin(
    @Body() body: UpdateNewMemberSequenceDto,
  ): Promise<NewMemberSequenceDto> {
    return new NewMemberSequenceDto(
      await this.sequence.update({
        firstActionId: body.firstActionId,
        secondActionId: body.secondActionId,
        now: new Date(),
      }),
    );
  }
}

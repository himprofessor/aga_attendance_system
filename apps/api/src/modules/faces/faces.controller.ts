import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { imageFileFilter, MAX_IMAGE_SIZE_BYTES } from '../../common/utils/image-file-filter';
import { FacesService } from './faces.service';

@ApiTags('faces')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Controller('students/:studentId/face')
export class FacesController {
  constructor(private readonly facesService: FacesService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Register a face image for a student (Admin only)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: {
        image: { type: 'string', format: 'binary', description: 'JPEG/PNG/WEBP photo, max 5MB, exactly one face' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
      fileFilter: imageFileFilter,
    }),
  )
  registerFace(@Param('studentId') studentId: string, @UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('An "image" file is required');
    }
    return this.facesService.registerFace(studentId, file);
  }

  @Get()
  @ApiOperation({ summary: 'List registered face images for a student' })
  listFaces(@Param('studentId') studentId: string, @CurrentUser() user: AuthUser) {
    return this.facesService.listFaces(studentId, user);
  }

  @Delete(':embeddingId')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a registered face image (Admin only)' })
  deleteFace(@Param('studentId') studentId: string, @Param('embeddingId') embeddingId: string) {
    return this.facesService.deleteFace(studentId, embeddingId);
  }
}

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { DeliverablesService } from './deliverables.service';
import { CreateDeliverableDto } from './dto/create-deliverable.dto';
import { UpdateDeliverableDto } from './dto/update-deliverable.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

const uploadStorage = diskStorage({
  destination: './uploads/deliverables',
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${unique}${extname(file.originalname)}`);
  },
});

@ApiTags('Deliverables')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('projects/:projectId/deliverables')
export class DeliverablesController {
  constructor(private deliverablesService: DeliverablesService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les livrables d\'un projet' })
  findAll(@Param('projectId') projectId: string) {
    return this.deliverablesService.findAll(projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Créer un livrable' })
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateDeliverableDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.create(projectId, dto, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'un livrable' })
  findOne(@Param('id') id: string) {
    return this.deliverablesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Modifier un livrable' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDeliverableDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.update(id, dto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer un livrable' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.remove(id, user.id);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Soumettre un livrable au comité' })
  submit(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.submit(id, user.id);
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'Historique des versions d\'un livrable' })
  getVersions(@Param('id') id: string) {
    return this.deliverablesService.getVersions(id);
  }

  @Post(':id/files')
  @ApiOperation({ summary: 'Joindre un fichier à un livrable' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: uploadStorage }))
  uploadFile(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.attachFile(id, file, user.id);
  }

  @Delete(':id/files/:fileId')
  @ApiOperation({ summary: 'Supprimer un fichier joint' })
  deleteFile(
    @Param('fileId') fileId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.deleteFile(fileId, user.id);
  }
}

/** Routes standalone (sans projectId) pour PATCH/DELETE/submit/versions */
@ApiTags('Deliverables')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('deliverables')
export class DeliverableStandaloneController {
  constructor(private deliverablesService: DeliverablesService) {}

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.deliverablesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDeliverableDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.update(id, dto, user.id);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.remove(id, user.id);
  }

  @Post(':id/submit')
  submit(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.submit(id, user.id);
  }

  @Get(':id/versions')
  getVersions(@Param('id') id: string) {
    return this.deliverablesService.getVersions(id);
  }

  @Post(':id/files')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: uploadStorage }))
  uploadFile(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.attachFile(id, file, user.id);
  }

  @Delete(':id/files/:fileId')
  deleteFile(
    @Param('fileId') fileId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.deliverablesService.deleteFile(fileId, user.id);
  }

  /** Endpoint pour servir les fichiers uploadés */
  @Get('uploads/:filename')
  serveFile(@Param('filename') filename: string, @Res() res: Response) {
    res.sendFile(filename, { root: join(process.cwd(), 'uploads', 'deliverables') });
  }
}

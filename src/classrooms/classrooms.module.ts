import { Module } from '@nestjs/common'
import { StreamsModule } from '../streams/streams.module.js'
import { ClassRoomsController } from './classrooms.controller.js'
import { ClassRoomsService } from './classrooms.service.js'

@Module({ imports: [StreamsModule], controllers: [ClassRoomsController], providers: [ClassRoomsService], exports: [ClassRoomsService] })
export class ClassRoomsModule {}

import { Module } from '@nestjs/common';
import { RevealController } from './reveal.controller';

@Module({ controllers: [RevealController] })
export class RevealModule {}

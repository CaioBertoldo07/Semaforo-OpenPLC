import React from "react";
import { Composition } from "remotion";
import { Apresentacao } from "./Video";
import { ALTURA, DURACAO, FPS, LARGURA } from "./tempo";

export const RemotionRoot: React.FC = () => (
  <Composition id="Apresentacao" component={Apresentacao} durationInFrames={DURACAO} fps={FPS} width={LARGURA} height={ALTURA} />
);

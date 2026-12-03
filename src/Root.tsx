import React from "react";
import { Composition } from "remotion";
import { Video } from "./Video";
import projeto from "./projeto.exemplo.json";
import type { Projeto } from "./tipos";

const p = projeto as Projeto;

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Video"
    component={Video}
    defaultProps={p}
    fps={p.fps}
    width={p.largura}
    height={p.altura}
    durationInFrames={p.duracao}
    calculateMetadata={({ props }) => ({
      durationInFrames: props.duracao,
      fps: props.fps,
      width: props.largura,
      height: props.altura,
    })}
  />
);

"use client";

import { useState } from "react";
import { About } from "./About";
import { AgentLog } from "./AgentLog";
import { Contact } from "./Contact";
import { Credentials } from "./Credentials";
import { Hero, HERO_PHOTO } from "./Hero";
import { HudFrame } from "./HudFrame";
import { Metrics } from "./Metrics";
import { Preloader } from "./Preloader";
import { Projects } from "./Projects";
import { Stack } from "./Stack";

export function HomeClient() {
  const [revealed, setRevealed] = useState(false);

  return (
    <main className="bg-tinta">
      <Preloader assets={[HERO_PHOTO]} onReveal={() => setRevealed(true)} />
      <div aria-hidden className="film-grain" />
      <HudFrame show={revealed} />
      <AgentLog show={revealed} />
      <Hero play={revealed} />
      <Metrics />
      <Projects />
      <About />
      <Stack />
      <Credentials />
      <Contact />
    </main>
  );
}

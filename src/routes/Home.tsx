import { ControlRoom } from "@/components/home/ControlRoom";
import { Faq } from "@/components/home/Faq";
import { Hero } from "@/components/home/Hero";
import { Playground } from "@/components/home/Playground";
import { ToyBox } from "@/components/home/ToyBox";
import { Treats } from "@/components/home/Treats";
import { Walkies } from "@/components/home/Walkies";
import { useTitle } from "@/lib/title";

export default function Home() {
  useTitle();
  return (
    <>
      <Hero />
      <Playground />
      <ToyBox />
      <Walkies />
      <ControlRoom />
      <Treats />
      <Faq />
    </>
  );
}

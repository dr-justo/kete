import { Bar, Footer, Game, Hero, Lessons, Notes, Sources, Table } from "@/components/sections";

export default function Home() {
  return (
    <>
      <Bar />
      <main>
        <Hero />
        <Table />
        <Lessons />
        <Game />
        <Notes />
        <Sources />
      </main>
      <Footer />
    </>
  );
}

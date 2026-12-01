import BeneficiosTabs from "@/components/BeneficiosTabs";
import Chat from "@/components/Chat";
import ModalidadesInterativas from "@/components/ModalidadesInterativas";
import QuizModalidade from "@/components/QuizModalidade";
import {
  Chamada,
  Clube,
  Depoimentos,
  Experimental,
  Faixa,
  Faq,
  Footer,
  Galeria,
  Header,
  Hero,
  Onde,
  Professores,
  Regiao,
  Semana,
  Sobre,
  Turma,
} from "@/components/Sections";
import { site } from "@/content/site";

export default function Page() {
  const s = site.secoes;
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Faixa />
        {s.sobre && <Sobre />}
        {s.modalidades && <ModalidadesInterativas />}
        {s.semana && <Semana />}
        {s.professores && <Professores />}
        {s.beneficios && <BeneficiosTabs />}
        {s.clube && <Clube />}
        {s.depoimentos && <Depoimentos />}
        {s.galeria && <Galeria />}
        {s.experimental && <Experimental />}
        {s.turma && <Turma />}
        {s.onde && <Onde />}
        {s.quiz && <QuizModalidade />}
        {s.faq && <Faq />}
        {s.chamada && <Chamada />}
        {s.regiao && <Regiao />}
      </main>
      <Footer />
      <Chat />
    </>
  );
}

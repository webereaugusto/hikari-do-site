import BeneficiosTabs from "@/components/BeneficiosTabs";
import Chat from "@/components/Chat";
import ModalidadesInterativas from "@/components/ModalidadesInterativas";
import QuizModalidade from "@/components/QuizModalidade";
import {
  AtividadesColetivas,
  Chamada,
  Depoimentos,
  Experimental,
  Faixa,
  Faq,
  Footer,
  Galeria,
  Header,
  Hero,
  Inclusao,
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
        {s.atividades && <AtividadesColetivas />}
        {s.semana && <Semana />}
        {s.professores && <Professores />}
        {s.beneficios && <BeneficiosTabs />}
        {s.inclusao && <Inclusao />}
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

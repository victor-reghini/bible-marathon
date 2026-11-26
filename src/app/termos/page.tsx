import Link from "next/link";
import { AppShell } from "@/presentation/components/app-shell";
import { CURRENT_LEGAL_VERSION } from "@/application/use-cases/user-privacy.use-case";

export default function TermsPage() {
  return (
    <AppShell
      title="Termos de Uso"
      subtitle={`Regras de utilização da plataforma Bible Marathon (Versão ${CURRENT_LEGAL_VERSION}).`}
    >
      <article className="space-y-6 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 text-sm leading-relaxed text-[#2A231C] sm:p-8 sm:text-base">
        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            1. Objeto e Natureza do Serviço
          </h2>
          <p className="text-[#5C5145]">
            O Bible Marathon é uma ferramenta digital pessoal e comunitária voltada ao planejamento e
            acompanhamento de leitura bíblica, permitindo criar planos por sequência de livros,
            capítulos ou trechos intercalados, acompanhar previsões de conclusão, registrar
            anotações diárias e visualizar métricas por tradução.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            2. Cadastro, Conta e Segurança
          </h2>
          <p className="text-[#5C5145]">
            Para salvar planos pessoais, inscrições e registros de leitura, é necessário criar uma
            conta com endereço de e-mail válido e senha. O titular da conta é responsável pela
            confidencialidade de suas credenciais de acesso e pelas ações realizadas enquanto
            autenticado.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            3. Planos Pessoais, Planos Públicos e Privacidade do Diário
          </h2>
          <p className="text-[#5C5145]">
            Os planos criados pelo usuário são privados por padrão. Caso o usuário opte
            expressamente por marcar um plano como público, apenas a estrutura do plano (título,
            descrição e sequência de passagens bíblicas) ficará visível para outros usuários
            utilizarem ou copiarem. Registros diários de leitura, marcadores de humor e
            comentários pessoais nunca são tornados públicos e permanecem restritos à conta do
            titular.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            4. Propriedade Intelectual e Traduções Bíblicas
          </h2>
          <p className="text-[#5C5145]">
            O aplicativo não hospeda nem reproduz o texto integral de traduções bíblicas protegidas
            por direitos autorais, limitando-se a catalogar referências estruturais (nomes de
            livros, quantidade de capítulos por cânon e intervalos selecionados pelo usuário) para
            fins de acompanhamento de leitura.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            5. Exclusão de Dados e Encerramento da Conta
          </h2>
          <p className="text-[#5C5145]">
            O usuário pode, a qualquer momento e sem burocracia, exportar seus dados em formato JSON,
            excluir apenas seus registros e planos mantendo a conta ativa, ou excluir
            definitivamente sua conta e todos os dados associados na página{" "}
            <Link href="/conta" className="font-semibold text-[#3E5C45] underline">
              Conta e Segurança
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            6. Legislação Aplicável e Foro
          </h2>
          <p className="text-[#5C5145]">
            Estes Termos de Uso são regidos pelas leis da República Federativa do Brasil, incluindo
            a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018) e o Marco Civil da
            Internet (Lei nº 12.965/2014). Para mais detalhes sobre o tratamento de dados, consulte
            nossa{" "}
            <Link href="/privacidade" className="font-semibold text-[#3E5C45] underline">
              Política de Privacidade
            </Link>
            .
          </p>
        </section>
      </article>
    </AppShell>
  );
}

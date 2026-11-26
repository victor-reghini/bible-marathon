import Link from "next/link";
import { AppShell } from "@/presentation/components/app-shell";
import { CURRENT_LEGAL_VERSION } from "@/application/use-cases/user-privacy.use-case";

export default function PrivacyPolicyPage() {
  return (
    <AppShell
      title="Política de Privacidade (LGPD)"
      subtitle={`Transparência sobre coleta, uso e exclusão de dados conforme a Lei nº 13.709/2018 (Versão ${CURRENT_LEGAL_VERSION}).`}
    >
      <article className="space-y-6 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 text-sm leading-relaxed text-[#2A231C] sm:p-8 sm:text-base">
        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            1. Dados Pessoais Coletados e Finalidade
          </h2>
          <p className="text-[#5C5145]">
            Coletamos exclusivamente os dados necessários para o funcionamento do aplicativo:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-[#5C5145]">
            <li>
              <strong className="text-[#2A231C]">Identificação e autenticação:</strong> endereço de
              e-mail, nome de exibição e identificador único gerado pelo Firebase Authentication.
            </li>
            <li>
              <strong className="text-[#2A231C]">Planos e registros de leitura:</strong> planos
              criados, tradução escolhida, datas de início e conclusão, etapas concluídas, marcadores
              de humor e comentários opcionais inseridos no diário.
            </li>
            <li>
              <strong className="text-[#2A231C]">Registro de consentimento:</strong> data e versão
              destes Termos e desta Política aceitas pelo titular.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            2. Dados Sensíveis (Convicção Religiosa) e Base Legal
          </h2>
          <p className="text-[#5C5145]">
            Nos termos do Art. 5º, inciso II, e Art. 11 da LGPD, informações sobre hábitos de
            leitura bíblica, anotações espirituais e preferência de tradução podem revelar convicção
            religiosa. Esses dados são tratados exclusivamente mediante seu consentimento específico
            e destacado ao criar a conta, estritamente para prover as funcionalidades solicitadas por
            você. Nunca utilizamos esses dados para publicidade, perfilamento comercial ou venda a
            terceiros.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            3. Compartilhamento e Operadores Técnicos
          </h2>
          <p className="text-[#5C5145]">
            Seus registros diários, comentários e planos privados não são compartilhados com outros
            usuários. Apenas planos que você marcar voluntariamente como públicos ficam visíveis na
            galeria de planos (sem expor seu e-mail ou diário). Para operar a infraestrutura,
            utilizamos os seguintes operadores com comunicação criptografada via TLS:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-[#5C5145]">
            <li>
              <strong className="text-[#2A231C]">Google Firebase Authentication:</strong>{" "}
              gerenciamento seguro de login, alteração e recuperação de senha.
            </li>
            <li>
              <strong className="text-[#2A231C]">NeonDB (PostgreSQL):</strong> armazenamento dos
              planos, inscrições, traduções e registros de leitura.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            4. Cookies e Armazenamento Local (PWA)
          </h2>
          <p className="text-[#5C5145]">
            Não utilizamos cookies de rastreamento publicitário ou ferramentas de análise de
            terceiros. O aplicativo utiliza apenas armazenamento técnico do navegador (IndexedDB do
            Firebase Auth para manter sua sessão e cache estático do Service Worker para recursos
            visuais do PWA). Chamadas autenticadas à API nunca são armazenadas no cache offline do
            Service Worker.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            5. Direitos do Titular (Art. 18 da LGPD)
          </h2>
          <p className="text-[#5C5145]">
            Você tem direito garantido à confirmação da existência de tratamento, acesso, correção,
            portabilidade e eliminação dos seus dados pessoais diretamente no aplicativo em{" "}
            <Link href="/conta" className="font-semibold text-[#3E5C45] underline">
              Conta e Segurança
            </Link>
            :
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-[#5C5145]">
            <li>
              <strong className="text-[#2A231C]">Portabilidade e Acesso:</strong> exporte todos os
              seus dados em formato JSON estruturado com um clique.
            </li>
            <li>
              <strong className="text-[#2A231C]">Exclusão dos Dados de Leitura:</strong> remova todo
              o histórico de leituras, inscrições, traduções customizadas e planos pessoais mantendo
              sua conta ativa, caso deseje recomeçar do zero.
            </li>
            <li>
              <strong className="text-[#2A231C]">Exclusão Definitiva da Conta:</strong> apague
              permanentemente todos os seus registros no banco de dados (NeonDB) e sua credencial de
              acesso (Firebase Auth) de forma imediata e irreversível.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
            6. Retenção e Segurança
          </h2>
          <p className="text-[#5C5145]">
            Mantemos seus dados enquanto sua conta estiver ativa. Após a solicitação de exclusão da
            conta, todos os registros pessoais vinculados ao seu identificador são removidos
            imediatamente do banco de dados principal e da autenticação. Também recomendamos
            consultar os{" "}
            <Link href="/termos" className="font-semibold text-[#3E5C45] underline">
              Termos de Uso
            </Link>
            .
          </p>
        </section>
      </article>
    </AppShell>
  );
}

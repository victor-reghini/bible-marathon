import type { MoodType } from "@/domain/entities/reading-log";
import type { PlanMode } from "@/domain/entities/reading-plan";
import type { Locale } from "@/domain/entities/user";

export interface UiDictionary {
  appTagline: string;
  nav: {
    home: string;
    today: string;
    plans: string;
    communities: string;
    diary: string;
    account: string;
    admin: string;
    newPlan: string;
    signIn: string;
    installMobile: string;
    installShort: string;
    terms: string;
    privacy: string;
  };
  common: {
    loading: string;
    retry: string;
    cancel: string;
    save: string;
    saving: string;
    delete: string;
    edit: string;
    close: string;
    back: string;
    confirm: string;
    noDate: string;
    days: string;
    day: string;
    steps: string;
    chapters: string;
    books: string;
    books66: string;
    books73: string;
    allTranslations: string;
    onlyFavorites: string;
    showAllTranslations: string;
    favoritesLabel: string;
    search: string;
    previous: string;
    next: string;
    pageOf: string;
    showingRange: string;
  };
  moods: Record<MoodType, { label: string; description: string }>;
  planModes: Record<PlanMode, string>;
  statuses: {
    on_track: string;
    ahead: string;
    behind: string;
    completed: string;
    flexible: string;
  };
  dashboard: {
    heroTitle: string;
    heroSubtitle: string;
    createFreeAccount: string;
    alreadyHaveAccount: string;
    publicPlansTitle: string;
    seeAll: string;
    viewSteps: string;
    hello: string;
    subtitle: string;
    logReading: string;
    newPlan: string;
    todayReading: string;
    pendingTodayPrefix: string;
    pendingTodaySuffix: string;
    overdueLabel: string;
    noPendingToday: string;
    openToday: string;
    addManual: string;
    lateBadge: string;
    uniqueChapters: string;
    currentStreak: string;
    readingsMonth: string;
    completedPlans: string;
    byPlanTitle: string;
    managePlans: string;
    noPlansTitle: string;
    noPlansDesc: string;
    explorePlans: string;
    createCustomPlan: string;
    completionForecast: string;
    averagePace: string;
    awaitingReadings: string;
    recalculate: string;
    byTranslationTitle: string;
    detailTranslations: string;
    noTranslationsTitle: string;
    noTranslationsDesc: string;
    completedInTranslation: string;
    noneCompletedInTranslation: string;
    accountDeletedNotice: string;
  };
  todayPage: {
    title: string;
    subtitle: string;
    signInTitle: string;
    signInDesc: string;
    planStepsTab: string;
    manualTab: string;
    noPendingTitle: string;
    noPendingDesc: string;
    markRead: string;
    withNotes: string;
    translationRead: string;
    readDate: string;
    bookLabel: string;
    chStart: string;
    chEnd: string;
    vStart: string;
    vEnd: string;
    moodPrompt: string;
    commentPrompt: string;
    commentPlaceholder: string;
    saveReading: string;
    confirmReading: string;
  };
  plansPage: {
    title: string;
    subtitle: string;
    createPlan: string;
    tabActive: string;
    tabMine: string;
    tabPublic: string;
    tabCompleted: string;
    leavePlan: string;
    leavePlanTitle: string;
    leavePlanDesc: string;
    startPlan: string;
    copyToMe: string;
    makePublic: string;
    makePrivate: string;
    publicBadge: string;
    privateBadge: string;
    sharedBadge: string;
    deleteSimpleConfirm: string;
    deleteSharedTitle: string;
    deleteSharedWarning: string;
    openTracking: string;
    jumpToPending: string;
  };
  communitiesPage: {
    title: string;
    subtitle: string;
    createTitle: string;
    createButton: string;
    myCommunities: string;
    explorePublic: string;
    joinByCode: string;
    invitePlaceholder: string;
    joinButton: string;
    leaveCommunity: string;
    organizerOnlyHint: string;
    membersCount: string;
    postsTab: string;
    plansTab: string;
    metricsTab: string;
    newPost: string;
    postTitle: string;
    postContent: string;
    publishPost: string;
    like: string;
    liked: string;
    sharePlan: string;
    selectPlanToShare: string;
    noPosts: string;
    noSharedPlans: string;
    memberLikeHint: string;
    metricsPunctuality: string;
    metricsDelay: string;
    metricsPerseverance: string;
    metricsCompletion: string;
    metricsStreakAvg: string;
    followerTable: string;
    participantCol: string;
    progressCol: string;
    streakCol: string;
    statusCol: string;
    inviteCodeLabel: string;
    publicLabel: string;
    privateLabel: string;
    visibilityLabel: string;
    publicOptionDesc: string;
    privateOptionDesc: string;
    makePublic: string;
    makePrivate: string;
    copyInviteCode: string;
    inviteCodeCopied: string;
    regenerateCode: string;
    regenerateCodeConfirm: string;
    privateCodeOrganizerOnly: string;
  };
  adminPage: {
    title: string;
    subtitle: string;
    forbidden: string;
    searchPlaceholder: string;
    makeOrganizer: string;
    removeOrganizer: string;
    roleAdmin: string;
    roleOrganizer: string;
    roleMember: string;
  };
  accountPage: {
    title: string;
    subtitle: string;
    profileTitle: string;
    connectedAs: string;
    displayName: string;
    preferredLanguage: string;
    defaultTranslation: string;
    saveProfile: string;
    favoriteTranslationsTitle: string;
    favoriteTranslationsDesc: string;
    filterByLang: string;
    allLanguages: string;
    changePasswordTitle: string;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
    updatePassword: string;
    sendResetEmail: string;
    signOut: string;
    lgpdTitle: string;
    lgpdDesc: string;
    exportJson: string;
    purgeData: string;
    deleteAccount: string;
    adminPanelLink: string;
  };
}

export const LOCALE_LABELS: Record<Locale, string> = {
  pt: "Português",
  en: "English",
  es: "Español",
  it: "Italiano",
  fr: "Français",
};

export const DICTIONARIES: Record<Locale, UiDictionary> = {
  pt: {
    appTagline: "Caderno de leitura",
    nav: {
      home: "Início",
      today: "Hoje",
      plans: "Planos",
      communities: "Comunidades",
      diary: "Diário",
      account: "Conta",
      admin: "Admin",
      newPlan: "Criar novo plano",
      signIn: "Entrar na conta",
      installMobile: "Instalar no celular",
      installShort: "Instalar",
      terms: "Termos de Uso",
      privacy: "Privacidade (LGPD)",
    },
    common: {
      loading: "Carregando...",
      retry: "Tentar novamente",
      cancel: "Cancelar",
      save: "Salvar",
      saving: "Salvando...",
      delete: "Excluir",
      edit: "Editar",
      close: "Fechar",
      back: "Voltar",
      confirm: "Confirmar",
      noDate: "Sem data definida",
      days: "dias",
      day: "Dia",
      steps: "etapas",
      chapters: "capítulos",
      books: "livros",
      books66: "66 livros",
      books73: "73 livros",
      allTranslations: "Todas as traduções",
      onlyFavorites: "Favoritas",
      showAllTranslations: "Mostrar todas",
      favoritesLabel: "Traduções favoritas",
      search: "Buscar",
      previous: "Anterior",
      next: "Próxima",
      pageOf: "Página {page} de {total}",
      showingRange: "Mostrando {start}-{end} de {total}",
    },
    moods: {
      inspired: { label: "Inspirado", description: "Texto falou fundo e trouxe clareza" },
      peaceful: { label: "Em paz", description: "Leitura serena e consoladora" },
      reflective: { label: "Reflexivo", description: "Momento de meditação e estudo" },
      grateful: { label: "Grato", description: "Senso de gratidão e louvor" },
      challenged: { label: "Desafiado", description: "Exigiu atenção ou mudança prática" },
      tired: { label: "Cansado", description: "Leitura feita com esforço hoje" },
    },
    planModes: {
      by_books: "Por livros",
      by_chapters: "Por capítulos/versículos",
      interleaved: "Intercalado",
    },
    statuses: {
      on_track: "Em dia",
      ahead: "Adiantado",
      behind: "Atrasado",
      completed: "Concluído",
      flexible: "Ritmo livre",
    },
    dashboard: {
      heroTitle: "Sua leitura bíblica, organizada no ritmo da sua rotina",
      heroSubtitle:
        "Crie planos por sequência de livros, capítulos intercalados ou versículos específicos. Registre sua leitura diária com anotações, acompanhe a previsão de conclusão e veja seu percentual completo em cada tradução.",
      createFreeAccount: "Criar conta gratuita",
      alreadyHaveAccount: "Já tenho conta",
      publicPlansTitle: "Planos públicos disponíveis",
      seeAll: "Ver todos",
      viewSteps: "Visualizar etapas do plano",
      hello: "Olá",
      subtitle: "Resumo das suas leituras, metas em andamento e avanço por tradução.",
      logReading: "Registrar leitura",
      newPlan: "Novo plano",
      todayReading: "Leitura de Hoje",
      pendingTodayPrefix: "Você tem",
      pendingTodaySuffix: "etapa(s) para ler",
      overdueLabel: "em atraso",
      noPendingToday:
        "Nenhuma etapa pendente nos seus planos hoje. Você também pode registrar uma leitura avulsa.",
      openToday: "Abrir leituras de hoje",
      addManual: "Incluir leitura manual",
      lateBadge: "Atrasada",
      uniqueChapters: "Capítulos únicos lidos",
      currentStreak: "Sequência atual",
      readingsMonth: "Registros no mês",
      completedPlans: "Planos concluídos",
      byPlanTitle: "Porcentagem por Planos",
      managePlans: "Gerenciar planos",
      noPlansTitle: "Nenhum plano iniciado ainda",
      noPlansDesc:
        "Escolha um plano público pronto ou monte o seu próprio plano ordenado por livros, capítulos ou intercalado.",
      explorePlans: "Explorar planos",
      createCustomPlan: "Criar plano personalizado",
      completionForecast: "Previsão de conclusão",
      averagePace: "Ritmo médio atual",
      awaitingReadings: "Aguardando leituras",
      recalculate: "Recalcular cronograma",
      byTranslationTitle: "Porcentagem por Traduções",
      detailTranslations: "Detalhar traduções",
      noTranslationsTitle: "Nenhuma tradução com leitura registrada",
      noTranslationsDesc:
        "Ao marcar uma etapa de plano ou registrar uma leitura avulsa, o percentual completo da tradução aparece aqui.",
      completedInTranslation: "Planos concluídos nesta tradução:",
      noneCompletedInTranslation: "Nenhum plano concluído nesta tradução ainda.",
      accountDeletedNotice:
        "Sua conta e todos os seus dados pessoais foram excluídos permanentemente.",
    },
    todayPage: {
      title: "Leitura do Dia",
      subtitle:
        "Marque as etapas do seu plano ou registre qualquer leitura avulsa com seu humor e anotações.",
      signInTitle: "Entre para registrar suas leituras",
      signInDesc:
        "Conecte-se à sua conta para marcar etapas de planos, anotar reflexões diárias e acompanhar seu histórico.",
      planStepsTab: "Etapas dos Planos",
      manualTab: "Inclusão Manual",
      noPendingTitle: "Nenhuma etapa pendente nos seus planos hoje",
      noPendingDesc:
        "Você pode iniciar um novo plano de leitura ou usar a aba Inclusão Manual para registrar capítulos lidos fora de um plano.",
      markRead: "Marcar lido",
      withNotes: "Com comentário / humor",
      translationRead: "Versão / Tradução lida",
      readDate: "Data da leitura",
      bookLabel: "Livro",
      chStart: "Capítulo inicial",
      chEnd: "Capítulo final",
      vStart: "Versículo inicial (opcional)",
      vEnd: "Versículo final (opcional)",
      moodPrompt: "Como foi sua leitura hoje? (opcional)",
      commentPrompt: "Comentário ou anotação pessoal (opcional)",
      commentPlaceholder:
        "Escreva o que chamou sua atenção ou como você se sentiu durante a leitura...",
      saveReading: "Registrar leitura",
      confirmReading: "Confirmar leitura",
    },
    plansPage: {
      title: "Planos de Leitura",
      subtitle: "Crie seus próprios planos, compartilhe publicamente ou siga roteiros prontos.",
      createPlan: "Criar novo plano",
      tabActive: "Em andamento",
      tabMine: "Meus planos",
      tabPublic: "Explorar públicos",
      tabCompleted: "Concluídos",
      leavePlan: "Sair do plano",
      leavePlanTitle: "Sair do plano de leitura",
      leavePlanDesc:
        "Ao sair deste plano, seu acompanhamento nessa inscrição será encerrado (leituras já registradas permanecem no diário).",
      startPlan: "Iniciar plano",
      copyToMe: "Copiar para mim",
      makePublic: "Tornar público",
      makePrivate: "Tornar privado",
      publicBadge: "Público",
      privateBadge: "Privado",
      sharedBadge: "Compartilhado",
      deleteSimpleConfirm: "Deseja excluir este plano privado?",
      deleteSharedTitle: "Confirmar exclusão de plano compartilhado",
      deleteSharedWarning:
        "Este plano está compartilhado (público ou em comunidade). Excluí-lo removerá também as inscrições vinculadas a ele. Deseja realmente excluir?",
      openTracking: "Abrir acompanhamento completo",
      jumpToPending: "Ir para primeira pendente",
    },
    communitiesPage: {
      title: "Comunidades de Leitura",
      subtitle:
        "Acompanhe publicações de organizadores, participe de planos compartilhados e curta reflexões.",
      createTitle: "Nova comunidade",
      createButton: "Criar comunidade",
      myCommunities: "Minhas comunidades",
      explorePublic: "Explorar comunidades",
      joinByCode: "Entrar com código de convite",
      invitePlaceholder: "Código (ex: A1B2C3D4)",
      joinButton: "Participar",
      leaveCommunity: "Sair da comunidade",
      organizerOnlyHint:
        "Apenas usuários com papel de Organizador (atribuído pelo administrador) podem criar comunidades.",
      membersCount: "membros",
      postsTab: "Publicações",
      plansTab: "Planos compartilhados",
      metricsTab: "Métricas dos seguidores",
      newPost: "Nova publicação",
      postTitle: "Título",
      postContent: "Mensagem para a comunidade",
      publishPost: "Publicar",
      like: "Curtir",
      liked: "Curtido",
      sharePlan: "Compartilhar plano na comunidade",
      selectPlanToShare: "Escolha um plano público ou seu",
      noPosts: "Nenhuma publicação do organizador ainda.",
      noSharedPlans: "Nenhum plano compartilhado nesta comunidade ainda.",
      memberLikeHint: "Membros podem curtir publicações e participar dos planos compartilhados.",
      metricsPunctuality: "Pontualidade",
      metricsDelay: "Em atraso",
      metricsPerseverance: "Perseverança (7d)",
      metricsCompletion: "Conclusão média",
      metricsStreakAvg: "Sequência média",
      followerTable: "Acompanhamento dos participantes",
      participantCol: "Participante",
      progressCol: "Progresso",
      streakCol: "Sequência",
      statusCol: "Situação",
      inviteCodeLabel: "Código de convite",
      publicLabel: "Pública",
      privateLabel: "Privada",
      visibilityLabel: "Visibilidade da comunidade",
      publicOptionDesc: "Visível na aba Explorar e aberta para qualquer leitor participar.",
      privateOptionDesc: "Oculta na busca pública; entrada apenas pelo código de convite.",
      makePublic: "Tornar pública",
      makePrivate: "Tornar privada",
      copyInviteCode: "Copiar código",
      inviteCodeCopied: "Código de convite copiado.",
      regenerateCode: "Gerar novo código",
      regenerateCodeConfirm: "Gerar um novo código invalidará o código anterior. Continuar?",
      privateCodeOrganizerOnly: "Comunidade privada: apenas o organizador pode compartilhar o código de convite.",
    },
    adminPage: {
      title: "Administração de Organizadores",
      subtitle: "Atribua ou remova o papel de Organizador para criação de comunidades.",
      forbidden: "Acesso restrito ao administrador principal da plataforma.",
      searchPlaceholder: "Buscar por nome ou e-mail...",
      makeOrganizer: "Tornar organizador",
      removeOrganizer: "Remover organizador",
      roleAdmin: "Admin",
      roleOrganizer: "Organizador",
      roleMember: "Membro",
    },
    accountPage: {
      title: "Conta e Segurança",
      subtitle: "Gerencie seu perfil, idioma, traduções favoritas, senha e privacidade (LGPD).",
      profileTitle: "Perfil e Preferências",
      connectedAs: "Conectado como",
      displayName: "Nome de exibição",
      preferredLanguage: "Idioma da interface",
      defaultTranslation: "Tradução bíblica padrão",
      saveProfile: "Salvar perfil",
      favoriteTranslationsTitle: "Traduções Favoritas",
      favoriteTranslationsDesc:
        "Marque as traduções que você mais usa para simplificar os menus de seleção do app.",
      filterByLang: "Filtrar por idioma",
      allLanguages: "Todos os idiomas",
      changePasswordTitle: "Alterar Senha",
      currentPassword: "Senha atual",
      newPassword: "Nova senha",
      confirmNewPassword: "Confirmar nova senha",
      updatePassword: "Atualizar senha",
      sendResetEmail: "Enviar e-mail de recuperação",
      signOut: "Sair da conta",
      lgpdTitle: "Privacidade e Dados (LGPD)",
      lgpdDesc: "Exerça seus direitos de acesso, portabilidade e eliminação dos dados pessoais.",
      exportJson: "Exportar dados (JSON)",
      purgeData: "Excluir meus dados",
      deleteAccount: "Excluir conta permanentemente",
      adminPanelLink: "Abrir painel de Admin (Organizadores)",
    },
  },
  en: {
    appTagline: "Reading notebook",
    nav: {
      home: "Home",
      today: "Today",
      plans: "Plans",
      communities: "Communities",
      diary: "Journal",
      account: "Account",
      admin: "Admin",
      newPlan: "Create plan",
      signIn: "Sign in",
      installMobile: "Install app",
      installShort: "Install",
      terms: "Terms of Use",
      privacy: "Privacy Policy",
    },
    common: {
      loading: "Loading...",
      retry: "Try again",
      cancel: "Cancel",
      save: "Save",
      saving: "Saving...",
      delete: "Delete",
      edit: "Edit",
      close: "Close",
      back: "Back",
      confirm: "Confirm",
      noDate: "No fixed date",
      days: "days",
      day: "Day",
      steps: "steps",
      chapters: "chapters",
      books: "books",
      books66: "66 books",
      books73: "73 books",
      allTranslations: "All translations",
      onlyFavorites: "Favorites",
      showAllTranslations: "Show all",
      favoritesLabel: "Favorite translations",
      search: "Search",
      previous: "Previous",
      next: "Next",
      pageOf: "Page {page} of {total}",
      showingRange: "Showing {start}-{end} of {total}",
    },
    moods: {
      inspired: { label: "Inspired", description: "Passage spoke deeply and brought clarity" },
      peaceful: { label: "Peaceful", description: "Calm and comforting reading" },
      reflective: { label: "Reflective", description: "Moment of meditation and study" },
      grateful: { label: "Grateful", description: "Sense of gratitude and praise" },
      challenged: { label: "Challenged", description: "Called for practical reflection" },
      tired: { label: "Tired", description: "Completed with extra effort today" },
    },
    planModes: {
      by_books: "By books",
      by_chapters: "By chapters/verses",
      interleaved: "Interleaved",
    },
    statuses: {
      on_track: "On track",
      ahead: "Ahead",
      behind: "Behind",
      completed: "Completed",
      flexible: "Flexible pace",
    },
    dashboard: {
      heroTitle: "Your Bible reading, organized at the pace of your routine",
      heroSubtitle:
        "Build reading plans by book order, interleaved tracks, or specific verses. Log daily readings with notes, track completion forecasts, and follow progress across every translation.",
      createFreeAccount: "Create free account",
      alreadyHaveAccount: "I already have an account",
      publicPlansTitle: "Available public plans",
      seeAll: "See all",
      viewSteps: "View plan steps",
      hello: "Hello",
      subtitle: "Overview of your readings, active goals, and translation progress.",
      logReading: "Log reading",
      newPlan: "New plan",
      todayReading: "Today's Reading",
      pendingTodayPrefix: "You have",
      pendingTodaySuffix: "step(s) to read",
      overdueLabel: "overdue",
      noPendingToday:
        "No pending plan steps today. You can still log a manual reading anytime.",
      openToday: "Open today's readings",
      addManual: "Add manual reading",
      lateBadge: "Overdue",
      uniqueChapters: "Unique chapters read",
      currentStreak: "Current streak",
      readingsMonth: "Logs this month",
      completedPlans: "Completed plans",
      byPlanTitle: "Progress by Plan",
      managePlans: "Manage plans",
      noPlansTitle: "No plans started yet",
      noPlansDesc:
        "Choose a public plan or create your own ordered by books, chapters, or interleaved tracks.",
      explorePlans: "Explore plans",
      createCustomPlan: "Create custom plan",
      completionForecast: "Estimated completion",
      averagePace: "Current average pace",
      awaitingReadings: "Awaiting logs",
      recalculate: "Recalculate schedule",
      byTranslationTitle: "Progress by Translation",
      detailTranslations: "Translation details",
      noTranslationsTitle: "No translations logged yet",
      noTranslationsDesc:
        "Once you log a plan step or manual reading, your full translation percentage appears here.",
      completedInTranslation: "Completed plans in this translation:",
      noneCompletedInTranslation: "No completed plans in this translation yet.",
      accountDeletedNotice:
        "Your account and all personal data have been permanently deleted.",
    },
    todayPage: {
      title: "Today's Reading",
      subtitle: "Check off your plan steps or log any manual reading with mood and notes.",
      signInTitle: "Sign in to log your readings",
      signInDesc: "Sign in to mark plan steps, save reflections, and view your reading history.",
      planStepsTab: "Plan Steps",
      manualTab: "Manual Entry",
      noPendingTitle: "No pending plan steps today",
      noPendingDesc: "Start a new plan or use Manual Entry to log chapters read outside a plan.",
      markRead: "Mark read",
      withNotes: "With note / mood",
      translationRead: "Bible translation",
      readDate: "Reading date",
      bookLabel: "Book",
      chStart: "Start chapter",
      chEnd: "End chapter",
      vStart: "Start verse (optional)",
      vEnd: "End verse (optional)",
      moodPrompt: "How was your reading today? (optional)",
      commentPrompt: "Personal reflection or note (optional)",
      commentPlaceholder: "Write what stood out to you during today's reading...",
      saveReading: "Log reading",
      confirmReading: "Confirm reading",
    },
    plansPage: {
      title: "Reading Plans",
      subtitle: "Create your own plans, share publicly, or follow existing schedules.",
      createPlan: "Create new plan",
      tabActive: "In progress",
      tabMine: "My plans",
      tabPublic: "Explore public",
      tabCompleted: "Completed",
      leavePlan: "Leave plan",
      leavePlanTitle: "Leave reading plan",
      leavePlanDesc:
        "Leaving this plan ends your active enrollment (already logged readings stay in your journal).",
      startPlan: "Start plan",
      copyToMe: "Copy to my plans",
      makePublic: "Make public",
      makePrivate: "Make private",
      publicBadge: "Public",
      privateBadge: "Private",
      sharedBadge: "Shared",
      deleteSimpleConfirm: "Delete this private plan?",
      deleteSharedTitle: "Confirm deletion of shared plan",
      deleteSharedWarning:
        "This plan is shared (public or inside a community). Deleting it also removes linked enrollments. Are you sure you want to delete it?",
      openTracking: "Open full tracker",
      jumpToPending: "Jump to first pending",
    },
    communitiesPage: {
      title: "Reading Communities",
      subtitle: "Follow organizer updates, join shared reading plans, and like posts.",
      createTitle: "New community",
      createButton: "Create community",
      myCommunities: "My communities",
      explorePublic: "Explore communities",
      joinByCode: "Join with invite code",
      invitePlaceholder: "Code (e.g. A1B2C3D4)",
      joinButton: "Join",
      leaveCommunity: "Leave community",
      organizerOnlyHint:
        "Only Organizer users (assigned by the administrator) can create communities.",
      membersCount: "members",
      postsTab: "Posts",
      plansTab: "Shared plans",
      metricsTab: "Follower metrics",
      newPost: "New post",
      postTitle: "Title",
      postContent: "Message to the community",
      publishPost: "Publish",
      like: "Like",
      liked: "Liked",
      sharePlan: "Share plan in community",
      selectPlanToShare: "Choose a public or personal plan",
      noPosts: "No organizer posts yet.",
      noSharedPlans: "No plans shared in this community yet.",
      memberLikeHint: "Members can like posts and join shared reading plans.",
      metricsPunctuality: "On time",
      metricsDelay: "Delayed",
      metricsPerseverance: "Perseverance (7d)",
      metricsCompletion: "Avg. completion",
      metricsStreakAvg: "Avg. streak",
      followerTable: "Follower progress",
      participantCol: "Member",
      progressCol: "Progress",
      streakCol: "Streak",
      statusCol: "Status",
      inviteCodeLabel: "Invite code",
      publicLabel: "Public",
      privateLabel: "Private",
      visibilityLabel: "Community visibility",
      publicOptionDesc: "Listed in Explore and open for any reader to join.",
      privateOptionDesc: "Hidden from public search; accessible only via invite code.",
      makePublic: "Make public",
      makePrivate: "Make private",
      copyInviteCode: "Copy code",
      inviteCodeCopied: "Invite code copied.",
      regenerateCode: "Generate new code",
      regenerateCodeConfirm: "Generating a new code will invalidate the previous one. Continue?",
      privateCodeOrganizerOnly: "Private community: only the organizer can share the invite code.",
    },
    adminPage: {
      title: "Organizer Management",
      subtitle: "Grant or revoke the Organizer role for community creation.",
      forbidden: "Restricted to the platform administrator.",
      searchPlaceholder: "Search by name or email...",
      makeOrganizer: "Make organizer",
      removeOrganizer: "Remove organizer",
      roleAdmin: "Admin",
      roleOrganizer: "Organizer",
      roleMember: "Member",
    },
    accountPage: {
      title: "Account & Security",
      subtitle: "Manage your profile, language, favorite translations, password, and privacy.",
      profileTitle: "Profile & Preferences",
      connectedAs: "Signed in as",
      displayName: "Display name",
      preferredLanguage: "Interface language",
      defaultTranslation: "Default translation",
      saveProfile: "Save profile",
      favoriteTranslationsTitle: "Favorite Translations",
      favoriteTranslationsDesc:
        "Star the translations you use most to keep selection menus short and focused.",
      filterByLang: "Filter by language",
      allLanguages: "All languages",
      changePasswordTitle: "Change Password",
      currentPassword: "Current password",
      newPassword: "New password",
      confirmNewPassword: "Confirm new password",
      updatePassword: "Update password",
      sendResetEmail: "Send recovery email",
      signOut: "Sign out",
      lgpdTitle: "Privacy & Data (LGPD)",
      lgpdDesc: "Exercise your rights to access, export, and delete personal data.",
      exportJson: "Export data (JSON)",
      purgeData: "Delete reading data",
      deleteAccount: "Delete account permanently",
      adminPanelLink: "Open Admin Panel (Organizers)",
    },
  },
  es: {
    appTagline: "Cuaderno de lectura",
    nav: {
      home: "Inicio",
      today: "Hoy",
      plans: "Planes",
      communities: "Comunidades",
      diary: "Diario",
      account: "Cuenta",
      admin: "Admin",
      newPlan: "Crear plan",
      signIn: "Iniciar sesión",
      installMobile: "Instalar app",
      installShort: "Instalar",
      terms: "Términos de Uso",
      privacy: "Privacidad",
    },
    common: {
      loading: "Cargando...",
      retry: "Reintentar",
      cancel: "Cancelar",
      save: "Guardar",
      saving: "Guardando...",
      delete: "Eliminar",
      edit: "Editar",
      close: "Cerrar",
      back: "Volver",
      confirm: "Confirmar",
      noDate: "Sin fecha fija",
      days: "días",
      day: "Día",
      steps: "etapas",
      chapters: "capítulos",
      books: "libros",
      books66: "66 libros",
      books73: "73 libros",
      allTranslations: "Todas las traducciones",
      onlyFavorites: "Favoritas",
      showAllTranslations: "Mostrar todas",
      favoritesLabel: "Traducciones favoritas",
      search: "Buscar",
      previous: "Anterior",
      next: "Siguiente",
      pageOf: "Página {page} de {total}",
      showingRange: "Mostrando {start}-{end} de {total}",
    },
    moods: {
      inspired: { label: "Inspirado", description: "El texto trajo claridad" },
      peaceful: { label: "En paz", description: "Lectura serena" },
      reflective: { label: "Reflexivo", description: "Momento de estudio" },
      grateful: { label: "Agradecido", description: "Gratitud y alabanza" },
      challenged: { label: "Desafiado", description: "Llamado a la acción" },
      tired: { label: "Cansado", description: "Leído con esfuerzo hoy" },
    },
    planModes: {
      by_books: "Por libros",
      by_chapters: "Por capítulos/versículos",
      interleaved: "Intercalado",
    },
    statuses: {
      on_track: "Al día",
      ahead: "Adelantado",
      behind: "Atrasado",
      completed: "Completado",
      flexible: "Ritmo libre",
    },
    dashboard: {
      heroTitle: "Tu lectura bíblica organizada al ritmo de tu rutina",
      heroSubtitle:
        "Crea planes por secuencia de libros, capítulos intercalados o versículos. Registra tu lectura diaria con notas, consulta previsiones y mide tu avance por traducción.",
      createFreeAccount: "Crear cuenta gratis",
      alreadyHaveAccount: "Ya tengo cuenta",
      publicPlansTitle: "Planes públicos disponibles",
      seeAll: "Ver todos",
      viewSteps: "Ver etapas del plan",
      hello: "Hola",
      subtitle: "Resumen de tus lecturas, metas activas y progreso por traducción.",
      logReading: "Registrar lectura",
      newPlan: "Nuevo plan",
      todayReading: "Lectura de Hoy",
      pendingTodayPrefix: "Tienes",
      pendingTodaySuffix: "etapa(s) para leer",
      overdueLabel: "atrasadas",
      noPendingToday: "Sin etapas pendientes hoy. También puedes registrar una lectura manual.",
      openToday: "Abrir lecturas de hoy",
      addManual: "Incluir lectura manual",
      lateBadge: "Atrasada",
      uniqueChapters: "Capítulos únicos leídos",
      currentStreak: "Racha actual",
      readingsMonth: "Registros del mes",
      completedPlans: "Planes completados",
      byPlanTitle: "Porcentaje por Planes",
      managePlans: "Gestionar planes",
      noPlansTitle: "Aún no has iniciado un plan",
      noPlansDesc: "Elige un plan público o crea uno personalizado por libros o capítulos.",
      explorePlans: "Explorar planes",
      createCustomPlan: "Crear plan personalizado",
      completionForecast: "Previsión de finalización",
      averagePace: "Ritmo medio actual",
      awaitingReadings: "Esperando lecturas",
      recalculate: "Recalcular calendario",
      byTranslationTitle: "Porcentaje por Traducciones",
      detailTranslations: "Detallar traducciones",
      noTranslationsTitle: "Sin traducciones registradas",
      noTranslationsDesc: "Al registrar una lectura verás aquí tu porcentaje por traducción.",
      completedInTranslation: "Planes completados en esta traducción:",
      noneCompletedInTranslation: "Ningún plan completado en esta traducción todavía.",
      accountDeletedNotice: "Tu cuenta y todos tus datos han sido eliminados permanentemente.",
    },
    todayPage: {
      title: "Lectura del Día",
      subtitle: "Marca las etapas de tu plan o registra una lectura manual con humor y notas.",
      signInTitle: "Inicia sesión para registrar lecturas",
      signInDesc: "Conéctate para marcar etapas, guardar reflexiones y consultar tu historial.",
      planStepsTab: "Etapas de Planes",
      manualTab: "Registro Manual",
      noPendingTitle: "Sin etapas pendientes hoy",
      noPendingDesc: "Inicia un plan o usa Registro Manual para añadir capítulos.",
      markRead: "Marcar leído",
      withNotes: "Con nota / humor",
      translationRead: "Traducción leída",
      readDate: "Fecha de lectura",
      bookLabel: "Libro",
      chStart: "Capítulo inicial",
      chEnd: "Capítulo final",
      vStart: "Versículo inicial (opcional)",
      vEnd: "Versículo final (opcional)",
      moodPrompt: "¿Cómo fue tu lectura hoy? (opcional)",
      commentPrompt: "Comentario personal (opcional)",
      commentPlaceholder: "Escribe lo que llamó tu atención...",
      saveReading: "Guardar lectura",
      confirmReading: "Confirmar lectura",
    },
    plansPage: {
      title: "Planes de Lectura",
      subtitle: "Crea tus planes, compártelos o sigue planes públicos.",
      createPlan: "Crear nuevo plan",
      tabActive: "En curso",
      tabMine: "Mis planes",
      tabPublic: "Explorar públicos",
      tabCompleted: "Completados",
      leavePlan: "Salir del plan",
      leavePlanTitle: "Salir del plan de lectura",
      leavePlanDesc: "Tu inscripción terminará, manteniendo las lecturas ya registradas en tu diario.",
      startPlan: "Iniciar plan",
      copyToMe: "Copiar a mi cuenta",
      makePublic: "Hacer público",
      makePrivate: "Hacer privado",
      publicBadge: "Público",
      privateBadge: "Privado",
      sharedBadge: "Compartido",
      deleteSimpleConfirm: "¿Eliminar este plan privado?",
      deleteSharedTitle: "Confirmar eliminación de plan compartido",
      deleteSharedWarning:
        "Este plan está compartido. Eliminarlo borrará las inscripciones vinculadas. ¿Deseas continuar?",
      openTracking: "Abrir seguimiento completo",
      jumpToPending: "Ir a primera pendiente",
    },
    communitiesPage: {
      title: "Comunidades de Lectura",
      subtitle: "Sigue publicaciones de organizadores, únete a planes y da me gusta.",
      createTitle: "Nueva comunidad",
      createButton: "Crear comunidad",
      myCommunities: "Mis comunidades",
      explorePublic: "Explorar comunidades",
      joinByCode: "Unirse con código",
      invitePlaceholder: "Código (ej: A1B2C3D4)",
      joinButton: "Unirse",
      leaveCommunity: "Salir de la comunidad",
      organizerOnlyHint: "Solo organizadores asignados por el administrador pueden crear comunidades.",
      membersCount: "miembros",
      postsTab: "Publicaciones",
      plansTab: "Planes compartidos",
      metricsTab: "Métricas de seguidores",
      newPost: "Nueva publicación",
      postTitle: "Título",
      postContent: "Mensaje",
      publishPost: "Publicar",
      like: "Me gusta",
      liked: "Te gusta",
      sharePlan: "Compartir plan en la comunidad",
      selectPlanToShare: "Elige un plan público o tuyo",
      noPosts: "Sin publicaciones aún.",
      noSharedPlans: "Sin planes compartidos aún.",
      memberLikeHint: "Los miembros pueden dar me gusta y unirse a los planes compartidos.",
      metricsPunctuality: "Puntualidad",
      metricsDelay: "Con atraso",
      metricsPerseverance: "Perseverancia (7d)",
      metricsCompletion: "Finalización media",
      metricsStreakAvg: "Racha media",
      followerTable: "Seguimiento de participantes",
      participantCol: "Participante",
      progressCol: "Progreso",
      streakCol: "Racha",
      statusCol: "Estado",
      inviteCodeLabel: "Código de invitación",
      publicLabel: "Pública",
      privateLabel: "Privada",
      visibilityLabel: "Visibilidad de la comunidad",
      publicOptionDesc: "Visible en Explorar y abierta para que cualquier lector se una.",
      privateOptionDesc: "Oculta de la búsqueda pública; acceso solo mediante código de invitación.",
      makePublic: "Hacer pública",
      makePrivate: "Hacer privada",
      copyInviteCode: "Copiar código",
      inviteCodeCopied: "Código de invitación copiado.",
      regenerateCode: "Generar nuevo código",
      regenerateCodeConfirm: "Generar un nuevo código invalidará el código anterior. ¿Continuar?",
      privateCodeOrganizerOnly: "Comunidad privada: solo el organizador puede compartir el código de invitación.",
    },
    adminPage: {
      title: "Administración de Organizadores",
      subtitle: "Asigna o quita el rol de Organizador.",
      forbidden: "Acceso restringido al administrador.",
      searchPlaceholder: "Buscar por nombre o correo...",
      makeOrganizer: "Hacer organizador",
      removeOrganizer: "Quitar organizador",
      roleAdmin: "Admin",
      roleOrganizer: "Organizador",
      roleMember: "Miembro",
    },
    accountPage: {
      title: "Cuenta y Seguridad",
      subtitle: "Gestiona perfil, idioma, traducciones favoritas, contraseña y privacidad.",
      profileTitle: "Perfil y Preferencias",
      connectedAs: "Conectado como",
      displayName: "Nombre visible",
      preferredLanguage: "Idioma de la interfaz",
      defaultTranslation: "Traducción predeterminada",
      saveProfile: "Guardar perfil",
      favoriteTranslationsTitle: "Traducciones Favoritas",
      favoriteTranslationsDesc: "Marca tus traducciones habituales para simplificar los selectores.",
      filterByLang: "Filtrar por idioma",
      allLanguages: "Todos los idiomas",
      changePasswordTitle: "Cambiar Contraseña",
      currentPassword: "Contraseña actual",
      newPassword: "Nueva contraseña",
      confirmNewPassword: "Confirmar nueva contraseña",
      updatePassword: "Actualizar contraseña",
      sendResetEmail: "Enviar correo de recuperación",
      signOut: "Cerrar sesión",
      lgpdTitle: "Privacidad y Datos (LGPD)",
      lgpdDesc: "Exporta o elimina tus datos y cuenta.",
      exportJson: "Exportar datos (JSON)",
      purgeData: "Eliminar mis datos",
      deleteAccount: "Eliminar cuenta permanentemente",
      adminPanelLink: "Abrir Panel Admin",
    },
  },
  it: {
    appTagline: "Diario di lettura",
    nav: {
      home: "Home",
      today: "Oggi",
      plans: "Piani",
      communities: "Comunità",
      diary: "Diario",
      account: "Account",
      admin: "Admin",
      newPlan: "Crea piano",
      signIn: "Accedi",
      installMobile: "Installa app",
      installShort: "Installa",
      terms: "Termini d'uso",
      privacy: "Privacy",
    },
    common: {
      loading: "Caricamento...",
      retry: "Riprova",
      cancel: "Annulla",
      save: "Salva",
      saving: "Salvataggio...",
      delete: "Elimina",
      edit: "Modifica",
      close: "Chiudi",
      back: "Indietro",
      confirm: "Conferma",
      noDate: "Senza data fissa",
      days: "giorni",
      day: "Giorno",
      steps: "tappe",
      chapters: "capitoli",
      books: "libri",
      books66: "66 libri",
      books73: "73 libri",
      allTranslations: "Tutte le traduzioni",
      onlyFavorites: "Preferite",
      showAllTranslations: "Mostra tutte",
      favoritesLabel: "Traduzioni preferite",
      search: "Cerca",
      previous: "Precedente",
      next: "Successiva",
      pageOf: "Pagina {page} di {total}",
      showingRange: "Visualizzati {start}-{end} di {total}",
    },
    moods: {
      inspired: { label: "Ispirato", description: "Il testo ha portato chiarezza" },
      peaceful: { label: "In pace", description: "Lettura serena" },
      reflective: { label: "Riflessivo", description: "Momento di studio" },
      grateful: { label: "Grato", description: "Senso di gratitudine" },
      challenged: { label: "Sfidato", description: "Richiede attenzione pratica" },
      tired: { label: "Stanco", description: "Lettura completata con impegno" },
    },
    planModes: {
      by_books: "Per libri",
      by_chapters: "Per capitoli/versetti",
      interleaved: "Intercalato",
    },
    statuses: {
      on_track: "In pari",
      ahead: "In anticipo",
      behind: "In ritardo",
      completed: "Completato",
      flexible: "Ritmo libero",
    },
    dashboard: {
      heroTitle: "La tua lettura biblica, organizzata al tuo ritmo",
      heroSubtitle:
        "Crea piani per sequenza di libri, capitoli intercalati o versetti. Registra le letture quotidiane con note, stime di completamento e percentuali per traduzione.",
      createFreeAccount: "Crea account gratuito",
      alreadyHaveAccount: "Ho già un account",
      publicPlansTitle: "Piani pubblici disponibili",
      seeAll: "Vedi tutti",
      viewSteps: "Vedi tappe del piano",
      hello: "Ciao",
      subtitle: "Riepilogo delle tue letture, obiettivi attivi e avanzamento per traduzione.",
      logReading: "Registra lettura",
      newPlan: "Nuovo piano",
      todayReading: "Lettura di Oggi",
      pendingTodayPrefix: "Hai",
      pendingTodaySuffix: "tappa/e da leggere",
      overdueLabel: "in ritardo",
      noPendingToday: "Nessuna tappa in sospeso oggi. Puoi comunque registrare una lettura manuale.",
      openToday: "Apri letture di oggi",
      addManual: "Aggiungi lettura manuale",
      lateBadge: "In ritardo",
      uniqueChapters: "Capitoli unici letti",
      currentStreak: "Serie attuale",
      readingsMonth: "Registrazioni del mese",
      completedPlans: "Piani completati",
      byPlanTitle: "Percentuale per Piani",
      managePlans: "Gestisci piani",
      noPlansTitle: "Nessun piano avviato",
      noPlansDesc: "Scegli un piano pubblico o creane uno personalizzato.",
      explorePlans: "Esplora piani",
      createCustomPlan: "Crea piano personalizzato",
      completionForecast: "Previsione di completamento",
      averagePace: "Ritmo medio attuale",
      awaitingReadings: "In attesa di letture",
      recalculate: "Ricalcola calendario",
      byTranslationTitle: "Percentuale per Traduzioni",
      detailTranslations: "Dettagli traduzioni",
      noTranslationsTitle: "Nessuna traduzione registrata",
      noTranslationsDesc: "Quando registri una lettura, la percentuale appare qui.",
      completedInTranslation: "Piani completati in questa traduzione:",
      noneCompletedInTranslation: "Nessun piano completato in questa traduzione.",
      accountDeletedNotice: "Il tuo account e tutti i dati personali sono stati eliminati.",
    },
    todayPage: {
      title: "Lettura del Giorno",
      subtitle: "Spunta le tappe del piano o registra una lettura manuale con note.",
      signInTitle: "Accedi per registrare le letture",
      signInDesc: "Accedi per salvare progressi, riflessioni e storico.",
      planStepsTab: "Tappe dei Piani",
      manualTab: "Inserimento Manuale",
      noPendingTitle: "Nessuna tappa in sospeso oggi",
      noPendingDesc: "Avvia un piano o usa l'inserimento manuale.",
      markRead: "Segna letto",
      withNotes: "Con nota / umore",
      translationRead: "Traduzione letta",
      readDate: "Data di lettura",
      bookLabel: "Libro",
      chStart: "Capitolo iniziale",
      chEnd: "Capitolo finale",
      vStart: "Versetto iniziale (opzionale)",
      vEnd: "Versetto finale (opzionale)",
      moodPrompt: "Com'è andata la lettura oggi? (opzionale)",
      commentPrompt: "Commento personale (opzionale)",
      commentPlaceholder: "Scrivi cosa ti ha colpito durante la lettura...",
      saveReading: "Registra lettura",
      confirmReading: "Conferma lettura",
    },
    plansPage: {
      title: "Piani di Lettura",
      subtitle: "Crea i tuoi piani, condividili o segui percorsi pubblici.",
      createPlan: "Crea nuovo piano",
      tabActive: "In corso",
      tabMine: "I miei piani",
      tabPublic: "Esplora pubblici",
      tabCompleted: "Completati",
      leavePlan: "Esci dal piano",
      leavePlanTitle: "Esci dal piano di lettura",
      leavePlanDesc: "La tua iscrizione verrà rimossa, mantenendo le letture già salvate nel diario.",
      startPlan: "Avvia piano",
      copyToMe: "Copia nel mio account",
      makePublic: "Rendi pubblico",
      makePrivate: "Rendi privato",
      publicBadge: "Pubblico",
      privateBadge: "Privato",
      sharedBadge: "Condiviso",
      deleteSimpleConfirm: "Eliminare questo piano privato?",
      deleteSharedTitle: "Conferma eliminazione del piano condiviso",
      deleteSharedWarning:
        "Questo piano è condiviso. Eliminandolo verranno rimosse anche le iscrizioni collegate. Confermi?",
      openTracking: "Apri monitoraggio completo",
      jumpToPending: "Vai alla prima in sospeso",
    },
    communitiesPage: {
      title: "Comunità di Lettura",
      subtitle: "Segui i post degli organizzatori, partecipa ai piani e metti Mi piace.",
      createTitle: "Nuova comunità",
      createButton: "Crea comunità",
      myCommunities: "Le mie comunità",
      explorePublic: "Esplora comunità",
      joinByCode: "Entra con codice invito",
      invitePlaceholder: "Codice (es: A1B2C3D4)",
      joinButton: "Partecipa",
      leaveCommunity: "Lascia comunità",
      organizerOnlyHint: "Solo gli organizzatori assegnati dall'admin possono creare comunità.",
      membersCount: "membri",
      postsTab: "Post",
      plansTab: "Piani condivisi",
      metricsTab: "Metriche dei membri",
      newPost: "Nuovo post",
      postTitle: "Titolo",
      postContent: "Messaggio",
      publishPost: "Pubblica",
      like: "Mi piace",
      liked: "Piaciuto",
      sharePlan: "Condividi piano nella comunità",
      selectPlanToShare: "Scegli un piano pubblico o tuo",
      noPosts: "Nessun post ancora.",
      noSharedPlans: "Nessun piano condiviso ancora.",
      memberLikeHint: "I membri possono mettere Mi piace ai post e partecipare ai piani.",
      metricsPunctuality: "Puntualità",
      metricsDelay: "In ritardo",
      metricsPerseverance: "Perseveranza (7g)",
      metricsCompletion: "Completamento medio",
      metricsStreakAvg: "Serie media",
      followerTable: "Andamento dei partecipanti",
      participantCol: "Partecipante",
      progressCol: "Progresso",
      streakCol: "Serie",
      statusCol: "Stato",
      inviteCodeLabel: "Codice invito",
      publicLabel: "Pubblica",
      privateLabel: "Privata",
      visibilityLabel: "Visibilità della comunità",
      publicOptionDesc: "Visibile in Esplora e aperta a qualsiasi lettore.",
      privateOptionDesc: "Nascosta dalla ricerca pubblica; accesso solo con codice invito.",
      makePublic: "Rendi pubblica",
      makePrivate: "Rendi privata",
      copyInviteCode: "Copia codice",
      inviteCodeCopied: "Codice invito copiato.",
      regenerateCode: "Genera nuovo codice",
      regenerateCodeConfirm: "Generare un nuovo codice annullerà il precedente. Continuare?",
      privateCodeOrganizerOnly: "Comunità privata: solo l'organizzatore può condividere il codice invito.",
    },
    adminPage: {
      title: "Gestione Organizzatori",
      subtitle: "Assegna o rimuovi il ruolo Organizzatore.",
      forbidden: "Accesso riservato all'amministratore.",
      searchPlaceholder: "Cerca per nome o email...",
      makeOrganizer: "Rendi organizzatore",
      removeOrganizer: "Rimuovi organizzatore",
      roleAdmin: "Admin",
      roleOrganizer: "Organizzatore",
      roleMember: "Membro",
    },
    accountPage: {
      title: "Account e Sicurezza",
      subtitle: "Gestisci profilo, lingua, traduzioni preferite, password e privacy.",
      profileTitle: "Profilo e Preferenze",
      connectedAs: "Connesso come",
      displayName: "Nome visualizzato",
      preferredLanguage: "Lingua dell'interfaccia",
      defaultTranslation: "Traduzione predefinita",
      saveProfile: "Salva profilo",
      favoriteTranslationsTitle: "Traduzioni Preferite",
      favoriteTranslationsDesc: "Seleziona le traduzioni usate più spesso per semplificare i menu.",
      filterByLang: "Filtra per lingua",
      allLanguages: "Tutte le lingue",
      changePasswordTitle: "Cambia Password",
      currentPassword: "Password attuale",
      newPassword: "Nuova password",
      confirmNewPassword: "Conferma nuova password",
      updatePassword: "Aggiorna password",
      sendResetEmail: "Invia email di recupero",
      signOut: "Esci",
      lgpdTitle: "Privacy e Dati (LGPD)",
      lgpdDesc: "Esporta o elimina i tuoi dati e l'account.",
      exportJson: "Esporta dati (JSON)",
      purgeData: "Elimina dati di lettura",
      deleteAccount: "Elimina account definitivamente",
      adminPanelLink: "Apri pannello Admin",
    },
  },
  fr: {
    appTagline: "Carnet de lecture",
    nav: {
      home: "Accueil",
      today: "Aujourd'hui",
      plans: "Plans",
      communities: "Communautés",
      diary: "Journal",
      account: "Compte",
      admin: "Admin",
      newPlan: "Créer un plan",
      signIn: "Connexion",
      installMobile: "Installer l'app",
      installShort: "Installer",
      terms: "Conditions d'utilisation",
      privacy: "Confidentialité",
    },
    common: {
      loading: "Chargement...",
      retry: "Réessayer",
      cancel: "Annuler",
      save: "Enregistrer",
      saving: "Enregistrement...",
      delete: "Supprimer",
      edit: "Modifier",
      close: "Fermer",
      back: "Retour",
      confirm: "Confirmer",
      noDate: "Sans date fixe",
      days: "jours",
      day: "Jour",
      steps: "étapes",
      chapters: "chapitres",
      books: "livres",
      books66: "66 livres",
      books73: "73 livres",
      allTranslations: "Toutes les traductions",
      onlyFavorites: "Favorites",
      showAllTranslations: "Tout afficher",
      favoritesLabel: "Traductions favorites",
      search: "Rechercher",
      previous: "Précédent",
      next: "Suivant",
      pageOf: "Page {page} sur {total}",
      showingRange: "Affichage {start}-{end} sur {total}",
    },
    moods: {
      inspired: { label: "Inspiré", description: "Passage marquant et lumineux" },
      peaceful: { label: "Paisible", description: "Lecture sereine" },
      reflective: { label: "Réflexif", description: "Temps de méditation" },
      grateful: { label: "Reconnaissant", description: "Gratitude et louange" },
      challenged: { label: "Interpellé", description: "Appel à l'action" },
      tired: { label: "Fatigué", description: "Lu avec effort aujourd'hui" },
    },
    planModes: {
      by_books: "Par livres",
      by_chapters: "Par chapitres/versets",
      interleaved: "Entrelacé",
    },
    statuses: {
      on_track: "À jour",
      ahead: "En avance",
      behind: "En retard",
      completed: "Terminé",
      flexible: "Rythme libre",
    },
    dashboard: {
      heroTitle: "Votre lecture biblique, organisée selon votre rythme",
      heroSubtitle:
        "Créez des plans par livres, chapitres entrelacés ou versets. Enregistrez vos lectures avec notes, suivez les prévisions de fin et votre progression par traduction.",
      createFreeAccount: "Créer un compte gratuit",
      alreadyHaveAccount: "J'ai déjà un compte",
      publicPlansTitle: "Plans publics disponibles",
      seeAll: "Voir tout",
      viewSteps: "Voir les étapes du plan",
      hello: "Bonjour",
      subtitle: "Résumé de vos lectures, objectifs actifs et progression par traduction.",
      logReading: "Enregistrer une lecture",
      newPlan: "Nouveau plan",
      todayReading: "Lecture du jour",
      pendingTodayPrefix: "Vous avez",
      pendingTodaySuffix: "étape(s) à lire",
      overdueLabel: "en retard",
      noPendingToday: "Aucune étape en attente aujourd'hui. Vous pouvez ajouter une lecture libre.",
      openToday: "Ouvrir les lectures du jour",
      addManual: "Ajouter une lecture manuelle",
      lateBadge: "En retard",
      uniqueChapters: "Chapitres uniques lus",
      currentStreak: "Série actuelle",
      readingsMonth: "Lectures ce mois-ci",
      completedPlans: "Plans terminés",
      byPlanTitle: "Progression par Plan",
      managePlans: "Gérer les plans",
      noPlansTitle: "Aucun plan commencé",
      noPlansDesc: "Choisissez un plan public ou créez le vôtre.",
      explorePlans: "Explorer les plans",
      createCustomPlan: "Créer un plan personnalisé",
      completionForecast: "Fin estimée",
      averagePace: "Rythme moyen actuel",
      awaitingReadings: "En attente",
      recalculate: "Recalculer le calendrier",
      byTranslationTitle: "Progression par Traduction",
      detailTranslations: "Détails des traductions",
      noTranslationsTitle: "Aucune traduction enregistrée",
      noTranslationsDesc: "Vos pourcentages par traduction apparaîtront ici.",
      completedInTranslation: "Plans terminés dans cette traduction :",
      noneCompletedInTranslation: "Aucun plan terminé dans cette traduction.",
      accountDeletedNotice: "Votre compte et toutes vos données ont été supprimés.",
    },
    todayPage: {
      title: "Lecture du Jour",
      subtitle: "Cochez les étapes du plan ou enregistrez une lecture libre avec votre ressenti.",
      signInTitle: "Connectez-vous pour enregistrer vos lectures",
      signInDesc: "Suivez vos plans et notez vos réflexions quotidiennes.",
      planStepsTab: "Étapes des Plans",
      manualTab: "Saisie Manuelle",
      noPendingTitle: "Aucune étape en attente aujourd'hui",
      noPendingDesc: "Démarrez un plan ou utilisez la saisie manuelle.",
      markRead: "Marquer lu",
      withNotes: "Avec note / humeur",
      translationRead: "Traduction lue",
      readDate: "Date de lecture",
      bookLabel: "Livre",
      chStart: "Chapitre début",
      chEnd: "Chapitre fin",
      vStart: "Verset début (optionnel)",
      vEnd: "Verset fin (optionnel)",
      moodPrompt: "Comment s'est passée votre lecture ? (optionnel)",
      commentPrompt: "Note personnelle (optionnel)",
      commentPlaceholder: "Notez ce qui vous a marqué...",
      saveReading: "Enregistrer",
      confirmReading: "Confirmer la lecture",
    },
    plansPage: {
      title: "Plans de Lecture",
      subtitle: "Créez vos plans, partagez-les ou suivez des parcours publics.",
      createPlan: "Créer un plan",
      tabActive: "En cours",
      tabMine: "Mes plans",
      tabPublic: "Explorer publics",
      tabCompleted: "Terminés",
      leavePlan: "Quitter le plan",
      leavePlanTitle: "Quitter le plan de lecture",
      leavePlanDesc: "Votre inscription prendra fin tout en conservant vos lectures passées.",
      startPlan: "Commencer",
      copyToMe: "Copier pour moi",
      makePublic: "Rendre public",
      makePrivate: "Rendre privé",
      publicBadge: "Public",
      privateBadge: "Privé",
      sharedBadge: "Partagé",
      deleteSimpleConfirm: "Supprimer ce plan privé ?",
      deleteSharedTitle: "Confirmer la suppression d'un plan partagé",
      deleteSharedWarning:
        "Ce plan est partagé. Sa suppression effacera les inscriptions associées. Confirmer ?",
      openTracking: "Ouvrir le suivi complet",
      jumpToPending: "Aller à la première en attente",
    },
    communitiesPage: {
      title: "Communautés de Lecture",
      subtitle: "Suivez les publications d'organisateurs, rejoignez des plans et aimez les posts.",
      createTitle: "Nouvelle communauté",
      createButton: "Créer une communauté",
      myCommunities: "Mes communautés",
      explorePublic: "Explorer",
      joinByCode: "Rejoindre avec un code",
      invitePlaceholder: "Code (ex: A1B2C3D4)",
      joinButton: "Rejoindre",
      leaveCommunity: "Quitter la communauté",
      organizerOnlyHint: "Seuls les organisateurs désignés par l'admin peuvent créer des communautés.",
      membersCount: "membres",
      postsTab: "Publications",
      plansTab: "Plans partagés",
      metricsTab: "Statistiques membres",
      newPost: "Nouvelle publication",
      postTitle: "Titre",
      postContent: "Message",
      publishPost: "Publier",
      like: "J'aime",
      liked: "Aimé",
      sharePlan: "Partager un plan",
      selectPlanToShare: "Choisir un plan public ou personnel",
      noPosts: "Aucune publication pour l'instant.",
      noSharedPlans: "Aucun plan partagé pour l'instant.",
      memberLikeHint: "Les membres peuvent aimer les publications et rejoindre les plans partagés.",
      metricsPunctuality: "Ponctualité",
      metricsDelay: "En retard",
      metricsPerseverance: "Persévérance (7j)",
      metricsCompletion: "Avancement moyen",
      metricsStreakAvg: "Série moyenne",
      followerTable: "Suivi des participants",
      participantCol: "Participant",
      progressCol: "Progrès",
      streakCol: "Série",
      statusCol: "Statut",
      inviteCodeLabel: "Code d'invitation",
      publicLabel: "Publique",
      privateLabel: "Privée",
      visibilityLabel: "Visibilité de la communauté",
      publicOptionDesc: "Visible dans Explorer et ouverte à tout lecteur.",
      privateOptionDesc: "Masquée de la recherche publique ; accès uniquement par code d'invitation.",
      makePublic: "Rendre publique",
      makePrivate: "Rendre privée",
      copyInviteCode: "Copier le code",
      inviteCodeCopied: "Code d'invitation copié.",
      regenerateCode: "Générer un nouveau code",
      regenerateCodeConfirm: "Générer un nouveau code invalidera le précédent. Continuer ?",
      privateCodeOrganizerOnly: "Communauté privée : seul l'organisateur peut partager le code d'invitation.",
    },
    adminPage: {
      title: "Gestion des Organisateurs",
      subtitle: "Attribuer ou retirer le rôle d'Organisateur.",
      forbidden: "Accès réservé à l'administrateur.",
      searchPlaceholder: "Rechercher par nom ou email...",
      makeOrganizer: "Nommer organisateur",
      removeOrganizer: "Retirer organisateur",
      roleAdmin: "Admin",
      roleOrganizer: "Organisateur",
      roleMember: "Membre",
    },
    accountPage: {
      title: "Compte et Sécurité",
      subtitle: "Gérez votre profil, langue, traductions favorites, mot de passe et confidentialité.",
      profileTitle: "Profil et Préférences",
      connectedAs: "Connecté en tant que",
      displayName: "Nom affiché",
      preferredLanguage: "Langue de l'interface",
      defaultTranslation: "Traduction par défaut",
      saveProfile: "Enregistrer le profil",
      favoriteTranslationsTitle: "Traductions Favorites",
      favoriteTranslationsDesc: "Sélectionnez vos traductions préférées pour raccourcir les listes.",
      filterByLang: "Filtrer par langue",
      allLanguages: "Toutes les langues",
      changePasswordTitle: "Changer le mot de passe",
      currentPassword: "Mot de passe actuel",
      newPassword: "Nouveau mot de passe",
      confirmNewPassword: "Confirmer le mot de passe",
      updatePassword: "Mettre à jour",
      sendResetEmail: "Envoyer un email de récupération",
      signOut: "Déconnexion",
      lgpdTitle: "Confidentialité et Données (LGPD)",
      lgpdDesc: "Exportez ou supprimez vos données et votre compte.",
      exportJson: "Exporter les données (JSON)",
      purgeData: "Supprimer mes données",
      deleteAccount: "Supprimer le compte définitivement",
      adminPanelLink: "Ouvrir le panneau Admin",
    },
  },
};

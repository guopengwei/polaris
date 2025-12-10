import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

const deepSearchVi = {
  breadcrumb: "Tìm kiếm chuyên sâu",
  pageTitle: "Nghiên cứu chuyên sâu",
  pageDescription:
    "Sử dụng quy trình lặp giữa Gemini và Google Search để khám phá các lựa chọn điều trị mới, bằng chứng lâm sàng và tài liệu tham khảo được cá nhân hóa theo hồ sơ y tế của bạn.",
  newSearch: {
    label: "Bạn muốn nghiên cứu về vấn đề gì?",
    title: "Bắt đầu tìm kiếm mới",
    description:
      "Mô tả câu hỏi lâm sàng hoặc quyết định điều trị mà bạn đang cân nhắc.",
    placeholder:
      "Ví dụ: Tìm hiểu về liệu pháp nhắm trúng đích và chiến lược phối hợp điều trị ung thư vú di căn ER+/HER2- sau khi bệnh tiến triển với thuốc ức chế CDK4/6.",
    button: "Bắt đầu tìm kiếm chuyên sâu",
    buttonLoading: "Đang khởi tạo...",
    helper:
      "Hệ thống sẽ thực hiện 3 vòng tìm kiếm chuyên sâu với Gemini và Google Search: bắt đầu từ phạm vi rộng, đi sâu vào các hướng tiềm năng, sau đó kiểm chứng bằng các báo cáo ca lâm sàng và thử nghiệm lâm sàng.",
    badges: {
      geminiWithSearch: "Gemini 3.0 + Google Search",
      rounds: "Số vòng: 3",
      references: "Tài liệu tham khảo: trích dẫn trong bài + nguồn tin cậy",
    },
    toastSuccess: "Đã thêm vào hàng đợi. Chúng tôi sẽ thông báo khi hoàn tất.",
    toastError: "Không thể bắt đầu tìm kiếm. Vui lòng thử lại.",
    paymentRequiredToast: "Nạp thêm tín dụng để bắt đầu tìm kiếm chuyên sâu.",
  },
  previousSearches: {
    title: "Lịch sử tìm kiếm",
    description:
      "Chọn một báo cáo để xem kết quả đầy đủ, chi tiết từng vòng và tài liệu tham khảo.",
    empty: "Chưa có lịch sử tìm kiếm. Hãy bắt đầu ở trên.",
  },
  reportViewer: {
    disclaimer:
      "Deep Search thực hiện ba vòng nghiên cứu tự động. Kết quả chỉ mang tính tham khảo, không thay thế lời khuyên y tế chuyên nghiệp.",
    emptyTitle: "Báo cáo tìm kiếm chuyên sâu",
    emptyDescription: "Chọn một mục từ lịch sử tìm kiếm để xem kết quả.",
    emptyHelper:
      "Bắt đầu tìm kiếm mới để tạo báo cáo nghiên cứu phù hợp, kèm theo trích dẫn tài liệu.",
    headerTitle: "Gemini Deep Search",
    status: {
      completed: "Hoàn tất",
      failed: "Thất bại",
      researching: "Đang nghiên cứu",
      queued: "Đang chờ xử lý",
      round1: "Vòng 1: Rà soát tổng quan (Phạm vi rộng)",
      round2: "Vòng 2: Phân tích chuyên sâu",
      round3: "Vòng 3: Kiểm chứng & Xác thực",
      generating: "Đang tạo báo cáo tổng hợp...",
    },
    progressLabel: "Tiến độ",
    patientContext: {
      title: "Ngữ cảnh bệnh nhân",
      description:
        "Thông tin tóm tắt & chỉ số sức khỏe được sử dụng cho quá trình nghiên cứu.",
      contextTitle: "Thông tin ngữ cảnh",
      contextEmpty: "Chưa có thông tin ngữ cảnh.",
      biomarkerTitle: "Tóm tắt chỉ số sức khỏe",
      biomarkerEmpty: "Chưa có dữ liệu chỉ số sức khỏe.",
    },
    rounds: {
      title: "Các vòng nghiên cứu",
      description:
        "Mỗi vòng nghiên cứu sẽ phát triển dựa trên kết quả của vòng trước để tìm kiếm bằng chứng có độ tin cậy cao hơn.",
      awaitingFirst: "Đang chờ kết quả vòng đầu tiên...",
      queuedTemplate: "Còn {count} vòng đang chờ xử lý.",
      badgeTemplate: "Vòng {n}",
      inProgress: "Đang thực hiện",
      toggleDetails: "Hiện/ẩn chi tiết",
      queryPrefix: "Truy vấn:",
      keyFindings: "Phát hiện chính",
      recommendationsTitle: "Đề xuất bước tiếp theo",
    },
    mainReport: {
      title: "Báo cáo tổng hợp",
      description:
        "Báo cáo chi tiết được tạo sau khi hoàn tất tất cả các vòng, bao gồm trích dẫn tài liệu.",
      pending:
        "Báo cáo cuối cùng sẽ hiển thị sau khi tất cả các vòng hoàn tất.",
    },
    references: {
      title: "Tài liệu tham khảo",
      description:
        "Các trích dẫn trong bài tương ứng với danh sách nguồn bên dưới.",
    },
  },
  reportCard: {
    status: {
      queued: "Đang chờ",
      processing: "Đang xử lý",
      completed: "Hoàn tất",
      failed: "Thất bại",
    },
    inProgress: "Đang thực hiện",
    citationsLabel: "trích dẫn",
    readyLabel: "Báo cáo sẵn sàng",
    roundProgressTemplate: "Tiến độ: {done} / {total} vòng",
  },
  citations: {
    empty: "Trích dẫn sẽ xuất hiện tại đây khi có ít nhất một vòng hoàn tất.",
    viewSource: "Xem nguồn",
    publishedPrefix: "Xuất bản: ",
    accessedPrefix: "Truy cập: ",
  },
} as const;

export const vi: TranslationDictionary = {
  languageName: "Tiếng Việt",
  common: {
    home: "Trang chủ",
    actions: {
      signIn: "Đăng nhập",
      signUp: "Đăng ký",
      getStarted: "Bắt đầu miễn phí",
      startFreeToday: "Bắt đầu miễn phí ngay",
      seeHowItWorks: "Xem cách hoạt động",
    },
    languageSwitcher: {
      label: "Ngôn ngữ",
      placeholder: "Chọn ngôn ngữ",
    },
    passwordField: {
      show: "Hiện mật khẩu",
      hide: "Ẩn mật khẩu",
    },
  },
  landing: {
    hero: {
      badge: "Định hướng Nghiên cứu & Thử nghiệm Lâm sàng",
      title: "Tự tin làm chủ hành trình sức khỏe",
      highlight: "Hành trình của bạn. Quyết định của bạn. Chúng tôi đồng hành.",
      description:
        "Polaris ở đây để hỗ trợ bạn và những người thân yêu. Trí tuệ nhân tạo tận tâm của chúng tôi cung cấp những thông tin rõ ràng, được cá nhân hóa, giúp bạn đưa ra quyết định sáng suốt và tự tin về sức khỏe của mình trên mọi chặng đường.",
      primaryCta: "Bắt đầu hành trình ngay",
      secondaryCta: "Tìm hiểu thêm",
      trustBadges: [
        "Miễn phí bắt đầu",
        "Không cần thẻ tín dụng",
        "Quyền riêng tư là ưu tiên hàng đầu",
      ],
    },
    patients: {
      badge: "Dành cho Bệnh nhân & Gia đình",
      heading: "Cùng khám phá các lựa chọn điều trị tốt hơn.",
      description:
        "Kết hợp khả năng phân tích AI tiên tiến với sự ấm áp từ mạng lưới hỗ trợ của bạn, Polaris là người bạn đồng hành từ việc thấu hiểu chẩn đoán đến khám phá các thử nghiệm lâm sàng mang lại hy vọng mới.",
      cta: "Bắt đầu hành trình",
      features: {
        aiCompanion: {
          title: "Trợ lý sức khỏe AI cá nhân",
          description:
            "Trợ lý AI luôn lắng nghe và thấu hiểu câu chuyện sức khỏe của bạn. Hệ thống giúp làm rõ các nghiên cứu, giải thích kết quả xét nghiệm, chuẩn bị cho các cuộc hẹn và nhẹ nhàng hướng dẫn bạn tới các lựa chọn điều trị và thử nghiệm lâm sàng phù hợp.",
        },
        supportTeam: {
          title: "Mạng lưới hỗ trợ luôn bên cạnh",
          description:
            "Bạn không bao giờ đơn độc. Dễ dàng mời gia đình và bạn bè giúp quản lý cuộc hẹn, theo dõi tiến trình và cùng nhau đưa ra những quyết định quan trọng.",
        },
        documentHub: {
          title: "Kho lưu trữ tài liệu an toàn",
          description:
            "Nơi an toàn và đơn giản để tải lên, sắp xếp và chia sẻ hồ sơ y tế. Từ kết quả xét nghiệm đến hình ảnh chẩn đoán, mọi thứ đều được tổ chức khoa học và sẵn sàng bất cứ khi nào bạn cần.",
        },
      },
    },
    caregivers: {
      badge: "Dành cho Nhóm hỗ trợ",
      heading: "Hỗ trợ người thân yêu với sự rõ ràng và tự tin.",
      description:
        "Dù bạn là người thân, bạn bè hay người chăm sóc chuyên nghiệp, Polaris cung cấp các công cụ và thông tin chi tiết giúp bạn mang lại sự hỗ trợ tốt nhất.",
      cta: "Tham gia Nhóm hỗ trợ",
      features: {
        monitor: {
          title: "Cái nhìn toàn diện về hành trình điều trị",
          description:
            "Bảng điều khiển thống nhất hiển thị trạng thái của mọi bệnh nhân bạn hỗ trợ, giúp bạn nắm bắt thông tin nhanh chóng mà không cần gọi điện hay nhắn tin liên tục.",
        },
        coordinate: {
          title: "Phối hợp chăm sóc liền mạch",
          description:
            "Trao đổi trực tiếp và an toàn với bệnh nhân. Nhận cập nhật thời gian thực về triệu chứng, thuốc và lịch hẹn, tất cả tại một nơi.",
        },
        assistant: {
          title: "Trợ lý AI cho nhóm của bạn",
          description:
            "Nhận thông tin chi tiết dựa trên dữ liệu và phân tích xu hướng để chuẩn bị cho các lần thăm khám. Tự tin hơn khi biết cần hỏi gì và cách hỗ trợ tốt nhất.",
        },
      },
    },
    howItWorks: {
      heading: "Bắt đầu thật đơn giản",
      description:
        "Không cần cài đặt phức tạp. Chỉ vài bước đơn giản để bắt đầu phối hợp chăm sóc.",
      steps: {
        create: {
          step: "1",
          title: "Tạo tài khoản",
          description:
            "Đăng ký làm bệnh nhân hoặc thành viên nhóm hỗ trợ rất nhanh chóng - chỉ mất chưa đầy hai phút.",
        },
        connect: {
          step: "2",
          title: "Kết nối mạng lưới chăm sóc",
          description:
            "Bệnh nhân mời gia đình, bạn bè hoặc người chăm sóc tham gia. Thành viên nhóm hỗ trợ chỉ cần chấp nhận lời mời để kết nối.",
        },
        manage: {
          step: "3",
          title: "Cùng quản lý hành trình sức khỏe",
          description:
            "Bắt đầu tải lên tài liệu, theo dõi triệu chứng, nhắn tin bảo mật và nhận những thông tin hữu ích từ AI.",
        },
      },
    },
    testimonials: {
      heading: "Những câu chuyện về hy vọng và sự trao quyền",
      description:
        "Lắng nghe chia sẻ từ những bệnh nhân và gia đình đã tìm thấy con đường mới cùng Polaris.",
      list: {
        sarah: {
          quote:
            "Polaris đã tìm thấy một thử nghiệm lâm sàng mà tôi không bao giờ tự tìm được. AI giúp tôi hiểu nó phù hợp thế nào với tình trạng của mình, và gia đình tôi đã ở đó để ủng hộ. Điều đó mang lại cho chúng tôi rất nhiều hy vọng.",
          author: "Sarah M.",
          role: "Bệnh nhân",
        },
        david: {
          quote:
            "Phân tích của AI đã phát hiện một hướng điều trị mới mà bác sĩ chưa đề cập. Chúng tôi mang thông tin đến cuộc hẹn tiếp theo, và nó đã dẫn đến thay đổi tích cực trong phác đồ điều trị của mẹ.",
          author: "David L.",
          role: "Con trai & Người hỗ trợ",
        },
        jennifer: {
          quote:
            "Mỗi tuần, Polaris cung cấp nghiên cứu mới nhất liên quan đến bệnh của bố. Chúng tôi cảm thấy chủ động hơn khi biết mình không bỏ lỡ các cơ hội có thể thay đổi cuộc sống. Bảng điều khiển giúp cả nhà luôn nắm bắt được tình hình.",
          author: "Jennifer K.",
          role: "Con gái & Điều phối viên chăm sóc",
        },
      },
    },
    cta: {
      heading:
        "Bắt đầu hành trình hướng tới các lựa chọn điều trị tốt hơn ngay hôm nay.",
      description:
        "Tham gia cộng đồng bệnh nhân tìm thấy hy vọng mới thông qua nghiên cứu AI và kết nối thử nghiệm lâm sàng, trong vòng tay yêu thương và hỗ trợ của gia đình, bạn bè.",
      primaryCta: "Bắt đầu miễn phí",
      secondaryCta: "Đăng nhập",
      footnote:
        "Miễn phí bắt đầu • Không cần thẻ tín dụng • Bạn nắm quyền kiểm soát",
    },
    footer: {
      description:
        "Giúp bạn và người thân điều hướng con đường đến sức khỏe tốt hơn với AI tận tâm và sự hỗ trợ từ cộng đồng.",
      product: {
        title: "Sản phẩm",
        links: {
          patients: "Dành cho Bệnh nhân & Gia đình",
          support: "Dành cho Nhóm hỗ trợ",
          features: "Tính năng",
          pricing: "Bảng giá",
        },
      },
      company: {
        title: "Công ty",
        links: {
          about: "Về chúng tôi",
          privacy: "Chính sách bảo mật",
          terms: "Điều khoản dịch vụ",
          security: "Bảo mật",
        },
      },
      support: {
        title: "Hỗ trợ",
        links: {
          docs: "Tài liệu",
          help: "Trung tâm trợ giúp",
          contact: "Liên hệ",
        },
      },
      legal:
        "© {year} {app}. Bảo lưu mọi quyền. Dịch vụ này chỉ dành cho mục đích thông tin và không thay thế cho lời khuyên, chẩn đoán hoặc điều trị y tế chuyên nghiệp. Luôn tìm kiếm lời khuyên của bác sĩ hoặc chuyên gia y tế nếu có bất kỳ câu hỏi nào liên quan đến tình trạng sức khỏe.",
    },
  },
  legal: {
    documents: legalDocuments.vi,
  },
  auth: {
    common: {
      emailLabel: "Email",
      passwordLabel: "Mật khẩu",
      nameLabel: "Họ và tên",
      newPasswordLabel: "Mật khẩu mới",
      confirmPasswordLabel: "Xác nhận mật khẩu mới",
      emailPlaceholder: "email.cua.ban@example.com",
      passwordPlaceholder: "Nhập mật khẩu",
      namePlaceholder: "Nhập họ và tên",
      forgotPasswordLink: "Quên mật khẩu?",
      backToSignIn: "Quay lại Đăng nhập",
      orContinue: "Hoặc tiếp tục với",
      socialLoginWith: "Tiếp tục với {provider}",
      sessionExpired:
        "Vì lý do bảo mật, phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.",
    },
    signIn: {
      title: "Chào mừng bạn trở lại",
      description: "Đăng nhập để tiếp tục hành trình sức khỏe.",
      button: "Đăng nhập",
      buttonLoading: "Đang đăng nhập...",
      noAccount: "Chưa có tài khoản?",
      noAccountCta: "Tạo tài khoản mới",
    },
    signUp: {
      title: "Đăng ký tài khoản",
      description:
        "Tham gia cộng đồng để nhận thông tin sức khỏe và hỗ trợ được cá nhân hóa. Bắt đầu hoàn toàn miễn phí.",
      roleLegend: "Bạn tham gia với vai trò nào?",
      roleHelper:
        "Thông tin này giúp chúng tôi cá nhân hóa trải nghiệm cho bạn. 'Nhóm hỗ trợ' bao gồm gia đình, bạn bè và những người tham gia chăm sóc.",
      roles: {
        patient: {
          label: "Tôi là Bệnh nhân hoặc Người nhà",
          description:
            "Tôi đang tìm kiếm hỗ trợ sức khỏe cho bản thân hoặc người thân.",
        },
        caregiver_support: {
          label: "Tôi thuộc Nhóm hỗ trợ",
          description: "Tôi tham gia để hỗ trợ và chăm sóc cho người khác.",
        },
      },
      button: "Tạo tài khoản",
      buttonLoading: "Đang tạo tài khoản...",
      terms: {
        template:
          "Khi tiếp tục, bạn đồng ý với {terms} và {privacy} của chúng tôi.",
        agreement:
          "Tôi đã đọc và đồng ý với {terms} và {privacy}, đồng thời xác nhận {medicalDisclaimer}.",
        termsLabel: "Điều khoản dịch vụ",
        privacyLabel: "Chính sách bảo mật",
        medicalDisclaimerLabel: "Tuyên bố miễn trừ trách nhiệm y tế",
      },
      hasAccount: "Đã có tài khoản?",
      hasAccountCta: "Đăng nhập tại đây",
    },
    forgotPassword: {
      title: "Quên mật khẩu?",
      description:
        "Đừng lo. Hãy nhập địa chỉ email của bạn và chúng tôi sẽ gửi liên kết đặt lại mật khẩu.",
      placeholder: "Nhập địa chỉ email",
      button: "Gửi liên kết đặt lại",
      buttonLoading: "Đang gửi...",
    },
    resetPassword: {
      title: "Đặt mật khẩu mới",
      description:
        "Tạo mật khẩu mới đủ mạnh cho tài khoản của bạn. Mật khẩu phải có ít nhất 8 ký tự.",
      button: "Đặt lại mật khẩu",
      buttonLoading: "Đang đặt lại...",
    },
    completeProfile: {
      titleTemplate: "Xin chào, {name}! Hãy hoàn tất hồ sơ của bạn.",
      description:
        "Một vài thông tin bổ sung sẽ giúp chúng tôi tối ưu trải nghiệm và kết nối bạn với các nguồn lực phù hợp.",
      roleLegend: "Vai trò chính của bạn là gì?",
      roleHelper:
        "Điều này giúp chúng tôi hiểu cách bạn sẽ sử dụng Polaris. Bạn có thể thay đổi sau.",
      button: "Hoàn tất hồ sơ",
      buttonLoading: "Đang lưu...",
    },
  },
  notFound: {
    message: "Ôi! Chúng tôi không thể tìm thấy trang đó.",
    detail:
      "Có vẻ như trang bạn đang tìm kiếm không tồn tại hoặc có thể đã bị di chuyển. Hãy để chúng tôi giúp bạn quay lại đúng hướng.",
  },
  todos: {
    title: "Việc cần làm",
    addTask: "Thêm việc mới",
    createTaskTitle: "Tạo công việc mới",
    createTaskDescription:
      "Thêm công việc mới với chi tiết, mức độ ưu tiên và hạn hoàn thành.",
    noTasksFound: "Chưa có công việc nào",
    noTasksFoundDetail: "Hãy thử thay đổi bộ lọc hoặc tạo công việc mới.",
    filters: {
      allTasks: "Tất cả",
      overdue: "Quá hạn",
      dueToday: "Hạn hôm nay",
      thisWeek: "Tuần này",
      completed: "Đã xong",
      allPriorities: "Mọi ưu tiên",
      urgent: "Khẩn cấp",
      high: "Cao",
      normal: "Bình thường",
      low: "Thấp",
      allCategories: "Tất cả danh mục",
      medication: "Thuốc",
      appointment: "Cuộc hẹn",
      exercise: "Vận động",
      diet: "Dinh dưỡng",
      labWork: "Xét nghiệm",
      other: "Khác",
    },
    form: {
      taskTitle: "Tên công việc",
      taskTitlePlaceholder: "Nhập nội dung công việc",
      priority: "Độ ưu tiên",
      selectPriority: "Chọn độ ưu tiên",
      category: "Danh mục",
      selectCategory: "Chọn danh mục",
      dueDate: "Hạn hoàn thành (Tùy chọn)",
      notes: "Ghi chú (Tùy chọn)",
      notesPlaceholder: "Thêm chi tiết hoặc hướng dẫn",
      addTask: "Thêm công việc",
      addingTask: "Đang thêm...",
    },
    item: {
      overdueBy: "Quá hạn",
      due: "Hạn",
    },
  },
  userNav: {
    homePage: "Trang chủ",
    accountSettings: "Cài đặt tài khoản",
    adminPanel: "Trang quản trị",
    logout: "Đăng xuất",
    avatarAlt: "Ảnh đại diện người dùng",
  },
  admin: {
    nav: {
      dashboard: "Bảng điều khiển",
      users: "Người dùng",
      patients: "Bệnh nhân",
      systemSettings: "Cài đặt hệ thống",
      roles: "Vai trò",
      permissions: "Quyền",
      settings: "Cài đặt",
      cache: "Quản lý bộ nhớ đệm",
    },
    userMenu: {
      accountSettings: "Cài đặt tài khoản",
      logout: "Đăng xuất",
      avatarAlt: "Ảnh đại diện người dùng",
    },
    dashboard: {
      metaTitle: "Bảng điều khiển",
      breadcrumb: "Bảng điều khiển",
      greetingTemplate: "👋 Xin chào, {name}",
      description:
        "Theo dõi hoạt động marketplace, chiến dịch, xuất dữ liệu và thanh toán.",
      metrics: {
        totalCampaigns: {
          title: "Tổng số chiến dịch",
          helper: "Các chương trình marketplace đang theo dõi",
        },
        activeConsents: {
          title: "Đồng ý đang hoạt động",
          helper: "Sự chấp thuận của bệnh nhân trên các chiến dịch",
        },
        pendingExports: {
          title: "Xuất dữ liệu chờ xử lý",
          helper: "Công việc đang xếp hàng hoặc xử lý",
        },
        pendingPayouts: {
          title: "Thanh toán chờ xử lý",
          helper: "Bút toán đang chờ xử lý",
        },
      },
      campaignManagement: {
        title: "Quản lý chiến dịch",
        description:
          "Xem trạng thái, tình hình đồng ý và kích hoạt thanh toán theo chiến dịch.",
        headers: {
          campaign: "Chiến dịch",
          reward: "Phần thưởng",
          consents: "Đồng ý",
          pending: "Đang chờ",
          lastExport: "Lần xuất cuối",
          status: "Trạng thái",
          actions: "Hành động",
        },
        rewardTypeFallback: "thẻ quà tặng",
        consentsActive: "đang hoạt động",
        consentsRevoked: "đã thu hồi",
        pendingExportsLabel: "Xuất dữ liệu",
        pendingRewardsLabel: "Phần thưởng",
        lastExportEmpty: "Chưa có lần xuất",
        statusSelectLabel: "Chọn trạng thái chiến dịch",
        queuePayouts: {
          idle: "Xếp hàng thanh toán",
          pending: "Đang xếp hàng…",
        },
      },
      recentConsents: {
        title: "Đồng ý gần đây",
        description:
          "Xem xét sự chấp thuận của bệnh nhân và chạy xuất dữ liệu thủ công.",
        headers: {
          patient: "Bệnh nhân",
          campaign: "Chiến dịch",
          status: "Trạng thái",
          updated: "Cập nhật",
          export: "Xuất",
        },
        statusActive: "Hoạt động",
        statusRevoked: "Đã thu hồi",
        patientUnknown: "Không rõ",
        emailUnknown: "Không có email",
        exportButtons: {
          idle: "Yêu cầu xuất",
          pending: "Đang yêu cầu…",
        },
      },
      audit: {
        title: "Hoạt động kiểm toán",
        description: "Sự kiện marketplace mới nhất",
        realtime: "Thời gian thực",
        empty: "Chưa có mục kiểm toán.",
        actorSystem: "Hệ thống",
        viewFullLog: "Xem toàn bộ nhật ký",
      },
      exportJobs: {
        title: "Tác vụ xuất",
        description: "Xuất chiến dịch đang xếp hàng hoặc xử lý",
        empty: "Không tìm thấy tác vụ xuất.",
        requestedByTemplate: "Được yêu cầu bởi {name}",
        created: "Tạo",
        completed: "Hoàn thành",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "Lô thanh toán",
        description: "Các đợt thanh toán gần đây",
        empty: "Chưa có lô thanh toán nào.",
        batchLabelTemplate: "Lô {id}",
        itemCountTemplate: "{count} mục",
        submitted: "Đã gửi",
        notes: "Ghi chú",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Đã cập nhật trạng thái chiến dịch",
        statusUpdateFailed: "Không thể cập nhật trạng thái",
        payoutQueued: "Đã xếp hàng lô thanh toán",
        payoutQueueFailed: "Không thể xếp hàng thanh toán",
        exportRequested: "Đã gửi yêu cầu xuất",
        exportRequestFailed: "Không thể yêu cầu xuất",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "Hội thoại Trợ lý AI (Chỉ đọc)",
      bannerDescription:
        "Bạn đang xem lịch sử hội thoại trợ lý của bệnh nhân. Nhóm hỗ trợ không thể gửi thay bệnh nhân.",
      cardTitle: "Trợ lý AI",
      cardDescription: "Xem hội thoại của bệnh nhân với trợ lý AI.",
      empty: "Bệnh nhân chưa bắt đầu hội thoại với trợ lý.",
      sidebarTitle: "Hội thoại",
      threadFallbackTitle: "Hội thoại chưa có tiêu đề",
      startedTemplate: "Bắt đầu {distance}",
      selectThread: "Chọn hội thoại để xem tin nhắn",
      noMessages: "Chưa có tin nhắn trong hội thoại này.",
      readOnlyNote:
        "Chế độ chỉ đọc. Nhóm hỗ trợ không thể gửi tin nhắn trong luồng này.",
    },
    messages: {
      noThreadTitle: "Luồng tin nhắn",
      noThreadDescription:
        "Chưa có luồng với bệnh nhân này. Luồng sẽ tạo khi bạn gửi tin đầu tiên.",
      conversationTitleTemplate: "Hội thoại với {name}",
      unreadBadgeTemplate: "{count} chưa đọc",
      emptyState: "Chưa có tin nhắn. Bắt đầu hội thoại bên dưới.",
      senderLabels: {
        patient: "Bệnh nhân",
        you: "Bạn",
      },
      statusLabels: {
        read: "Đã đọc",
        sent: "Đã gửi",
      },
      selectThreadPrompt: "Chọn hội thoại để xem tin nhắn",
      quickRepliesLabel: "Trả lời nhanh:",
      quickRepliesPlaceholder: "Chọn mẫu",
      textareaPlaceholder: "Nhập tin nhắn...",
      send: "Gửi",
      sending: "Đang gửi...",
      cannedResponses: {
        followUp: {
          label: "Cần theo dõi",
          content:
            "Chào bạn, cần theo dõi thêm. Bạn có thể cung cấp chi tiết hơn không?",
        },
        documentsReviewed: {
          label: "Đã xem tài liệu",
          content:
            "Tôi đã xem tài liệu của bạn và mọi thứ ổn. Hãy cho tôi biết nếu có câu hỏi.",
        },
        appointmentReminder: {
          label: "Nhắc nhở lịch hẹn",
          content:
            "Đây là lời nhắc lịch hẹn sắp tới. Vui lòng xác nhận tham dự.",
        },
        thankYou: {
          label: "Cảm ơn",
          content:
            "Cảm ơn bạn đã chia sẻ thông tin. Tôi sẽ xem và phản hồi sớm.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "không rõ",
        recently: "gần đây",
      },
      threadStartedTemplate: "Bắt đầu {distance}",
      noConversationSelected: "Chọn hội thoại để xem tin nhắn",
    },
  },
  dashboard: {
    title: "Bảng điều khiển",
    uploadDocument: "Tải lên tài liệu",
    reviewTimeline: "Xem lại dòng thời gian",
    inviteSupportTeam: "Mời thành viên nhóm hỗ trợ",
    getSecondOpinion: "Ý kiến thứ hai",
    greeting: "Xin chào, {preferredName}!",
    deepSearch: deepSearchVi,
    overview: {
      title: "Tổng quan",
      breadcrumb: "Tổng quan",
      welcomeBack: "Chào mừng bạn trở lại",
      healthSummary: "Tóm tắt tình trạng sức khỏe hiện tại.",
      pendingReviews: "Nhiệm vụ sắp tới",
      document: "Tài liệu",
      documents: "Tài liệu",
      upcomingEvents: "Sự kiện sắp tới",
      none: "Không có",
      assistantStatus: "Trạng thái phân tích hướng dẫn",
      ready: "Sẵn sàng",
      wakingUp: "Đang khởi động",
      totalDocuments: "Tổng số tài liệu",
      timelineEventsTracked: "Sự kiện đã theo dõi",
      biomarkersTracked: "Chỉ số sinh học",
      selfReportsThisWeek: "Báo cáo tuần này",
      latestDocuments: "Tài liệu mới nhất",
      latestDocumentsDescription:
        "Các tài liệu bạn vừa thêm và trạng thái xử lý.",
      buildYourHealthRecord: "Xây dựng hồ sơ sức khỏe",
      buildYourHealthRecordDescription:
        "Bắt đầu bằng cách tải lên hồ sơ y tế đầu tiên. Polaris sẽ tự động sắp xếp và tạo tóm tắt cũng như dòng thời gian cho bạn.",
      uploadDocumentAction: "Tải lên tài liệu",
      autoExtractTip:
        "Polaris tự động trích xuất chẩn đoán, thuốc và chỉ số sinh học trong vài giây.",
      untitledDocument: "Tài liệu chưa có tiêu đề",
      uploaded: "Đã tải lên",
      recentTimelineEvents: "Hoạt động gần đây",
      recentTimelineEventsDescription:
        "Các mốc quan trọng từ hành trình sức khỏe của bạn.",
      timelineStartsHere: "Hành trình sức khỏe bắt đầu từ đây",
      timelineStartsHereDescription:
        "Khi bạn thêm tài liệu, các sự kiện quan trọng sẽ tự động xuất hiện. Bạn cũng có thể tự thêm các sự kiện như cuộc hẹn hoặc đợt điều trị.",
      openTimeline: "Mở dòng thời gian",
      visitBrief: "Cần tóm tắt cho buổi khám?",
      visitBriefDescription:
        "Tạo bản tóm tắt sức khỏe để mang theo trong cuộc hẹn tiếp theo của bạn.",
      createTimelineEntry: "Thêm sự kiện mới",
      biomarkerHighlights: "Chỉ số sinh học nổi bật",
      biomarkerHighlightsDescription:
        "Kết quả xét nghiệm mới nhất và phân tích từ AI.",
      trackedBiomarker: "chỉ số theo dõi",
      trackedBiomarkers: "chỉ số theo dõi",
      flaggedValue: "giá trị đáng chú ý",
      flaggedValues: "giá trị đáng chú ý",
      trackFirstBiomarker: "Theo dõi chỉ số đầu tiên",
      trackFirstBiomarkerDescription:
        "Ghi lại kết quả xét nghiệm để theo dõi xu hướng và nhận cảnh báo từ AI về những thay đổi quan trọng.",
      logBiomarker: "Ghi chỉ số mới",
      baselineLabsTip:
        "Nhập kết quả xét nghiệm trong 90 ngày qua — Polaris sẽ giúp bạn phát hiện ngay các giá trị bất thường.",
      observed: "Kết quả",
      range: "Phạm vi tham chiếu",
      selfReportedNotes: "Ghi chú cá nhân",
      selfReportedNotesDescription:
        "Các triệu chứng và ghi chú bạn đã nhập gần đây.",
      entryLogged: "mục đã ghi",
      entriesLogged: "mục đã ghi",
      categoryTracked: "danh mục",
      categoriesTracked: "danh mục",
      highSeverityNote: "ghi chú quan trọng",
      highSeverityNotes: "ghi chú quan trọng",
      captureHowYouFeel: "Bạn cảm thấy thế nào?",
      captureHowYouFeelDescription:
        "Ghi chú hàng ngày giúp đội ngũ chăm sóc nắm bắt tình hình. Bắt đầu với triệu chứng, tâm trạng hoặc phản ứng thuốc.",
      addSelfReport: "Thêm ghi chú",
      sharingPatternTip:
        "Muốn chia sẻ với nhóm hỗ trợ? Gắn thẻ ghi chú để họ nhận được cập nhật.",
      symptom: "Triệu chứng:",
      unableToLoadDashboard: "Không thể tải bảng điều khiển",
      unableToLoadDashboardDescription:
        "Vui lòng làm mới trang hoặc thử lại sau.",
      workflowIllustrations: {
        title: "Hành trình Polaris của bạn",
        description:
          "Biến hồ sơ y tế thô thành dòng thời gian có cấu trúc, bảng điều khiển biomarker và hướng dẫn lâm sàng rõ ràng chỉ trong ba bước.",
        cta: "Bắt đầu",
        steps: {
          uploadRecords: {
            title: "Tải hồ sơ của bạn",
            description:
              "Kéo thả hình ảnh, ghi chú và báo cáo xét nghiệm. Polaris sắp xếp từng trang và tự động trích xuất biomarker, thuốc và ngữ cảnh lần khám.",
            badge: "Tài liệu",
          },
          seeTimeline: {
            title: "Xem dòng thời gian",
            description:
              "Mỗi tài liệu nuôi dòng thời gian Polaris, làm nổi bật các mốc quan trọng và biomarker để bạn theo dõi xu hướng mà không cần bảng tính.",
            badge: "Dòng thời gian",
          },
          reviewGuidelines: {
            title: "Xem lại hướng dẫn",
            description:
              "Bộ hướng dẫn toàn diện kiểu NCCN/ESMO chắt lọc nội dung phù hợp, nêu bật xét nghiệm còn thiếu và chuẩn bị bạn cho những cuộc trao đổi sâu.",
            badge: "Hướng dẫn",
          },
        },
        advanced: {
          title: "Công cụ nâng cao",
          badge: "Tính năng Pro",
          description:
            "Đồng hành cho nghiên cứu chuyên sâu và lập kế hoạch chăm sóc.",
          tools: {
            secondOpinion: {
              title: "Bản tóm tắt xin ý kiến thứ hai",
              description:
                "Đóng gói hồ sơ Polaris thành bản tóm tắt sẵn sàng cho bác sĩ, làm nổi bật biomarker chính, câu hỏi và bước theo dõi gợi ý.",
              tag: "Đánh giá chăm sóc",
              highlights: ["Tóm tắt buổi khám", "Câu hỏi cho chuyên gia"],
            },
            deepSearch: {
              title: "Không gian làm việc Deep Search",
              description:
                "Đặt câu hỏi phức tạp trên tài liệu, nghiên cứu mới nhất và bộ dữ liệu tham chiếu—Polaris trích dẫn mọi câu trả lời.",
              tag: "Nghiên cứu",
              highlights: ["Câu trả lời xuyên tài liệu", "Insight đã lưu"],
            },
            trialMatching: {
              title: "Ghép thử nghiệm",
              description:
                "Quét tức thì các thử nghiệm y học chính xác khớp với biomarker, chẩn đoán, vị trí và phác đồ điều trị của bạn.",
              tag: "Lựa chọn mới",
              highlights: ["Bộ lọc đủ điều kiện", "Theo dõi một cú nhấp"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Bảng điều khiển của nhóm hỗ trợ",
      breadcrumb: "Tổng quan",
      welcomeBack: "Chào mừng trở lại, {name}!",
      supportingPatient: "Bạn đang hỗ trợ {count} bệnh nhân.",
      supportingPatients: "Bạn đang hỗ trợ {count} bệnh nhân.",
      description:
        "Đây là không gian của bạn để quản lý lời mời, xem lại cập nhật và giao tiếp an toàn.",
      activePatients: "Bệnh nhân đang hoạt động",
      secureAccess: "Bạn có quyền truy cập an toàn",
      pendingInvitations: "Lời mời đang chờ xử lý",
      waitingResponse: "Đang chờ phản hồi của bạn",
      unreadThreads: "Chủ đề chưa đọc",
      newMessages: "Tin nhắn mới cần xem lại",
      activePatientsCount: "Bệnh nhân đang hoạt động ({count})",
      secureAccessDescription:
        "Bạn có quyền truy cập an toàn vào các bệnh nhân sau.",
      readyToSupport: "Sẵn sàng hỗ trợ",
      readyToSupportDescription:
        "Khi một bệnh nhân chấp nhận lời mời của bạn để tham gia nhóm chăm sóc của họ, họ sẽ xuất hiện ở đây.",
      pendingInvitationsCount: "Lời mời đang chờ xử lý ({count})",
      acceptInvitations:
        "Chấp nhận những lời mời này để bắt đầu hợp tác trong hành trình sức khỏe của họ.",
      allCaughtUp: "Tất cả đã được xử lý",
      noPendingInvitations: "Bạn không có lời mời nào đang chờ xử lý.",
      relationship: "Mối quan hệ:",
      unreadMessages: "Tin nhắn chưa đọc",
      upToDate: "Cập nhật",
      joined: "Đã tham gia",
      invited: "Đã mời",
      viewMessages: "Xem tin nhắn",
      manageAccess: "Quản lý quyền truy cập",
      invitationPending: "Lời mời đang chờ xử lý",
      reviewInvitation: "Xem lại lời mời",
      justNow: "vừa xong",
    },
    documents: {
      title: "Trung tâm tài liệu",
      breadcrumb: "Tài liệu",
      pageTitle: "Trung tâm tài liệu của bạn",
      pageDescription:
        "Đây là không gian trung tâm của bạn cho tất cả các hồ sơ sức khỏe. Theo dõi trạng thái của chúng và xem các thông tin chi tiết do AI cung cấp khi chúng được tạo ra.",
      upload: {
        dragDrop: "Kéo thả tài liệu vào đây, hoặc ",
        browse: "chọn tệp",
        acceptsTemplate: "Hỗ trợ PDF, JPEG, PNG · tối đa {size}MB mỗi tệp",
        features: {
          triage: {
            title: "Phân loại thông minh",
            description:
              "Tài liệu sẽ được đưa vào hàng đợi trích xuất AI ngay sau khi tải lên.",
          },
          storage: {
            title: "Lưu trữ an toàn",
            description:
              "Tệp được mã hóa khi lưu trữ và không rời khỏi khu vực Cloudflare của bạn.",
          },
        },
        messages: {
          invalidTypeTemplate:
            "{file} không phải là định dạng tệp được hỗ trợ.",
          tooLargeTemplate: "{file} vượt quá giới hạn {size}MB.",
          successTemplate: "Tải lên {file} thành công.",
          unexpectedResponse: "Máy chủ trả về phản hồi không mong đợi.",
          uploadFailed: "Tải tệp lên không thành công. Vui lòng thử lại.",
          unreachable: "Không thể kết nối tới máy chủ.",
        },
      },
      detail: {
        metaTitle: "Tài liệu",
        metaTitleDocument: "Tài liệu",
        breadcrumb: "Tài liệu",
        breadcrumbDocument: "Chi tiết tài liệu",
        backToDocuments: "Quay lại tài liệu",
        document: "Tài liệu",
        documentDetail: "Chi tiết tài liệu",
        uploaded: "Đã tải lên",
        source: "Nguồn",
        assistantQuickTake: "Tóm tắt nhanh của trợ lý",
        notSummarized:
          "Tài liệu này chưa được tóm tắt. Thử lại quá trình nhập liệu để tạo chế độ xem tường thuật.",
        tokensProcessed: "{count} mã thông báo đã được xử lý",
        highlightedFindings: "Những phát hiện nổi bật",
        fullText: "Toàn văn",
        clinicalNotes: "Ghi chú lâm sàng",
        original: "Bản gốc",
        inlineViewer: "Trình xem nội tuyến",
        structuredTextNotAvailable:
          "Văn bản có cấu trúc chưa có sẵn cho tài liệu này. Thử lại quá trình nhập liệu sau khi OCR hoàn tất.",
        reviewTab: "Xem lại",
        reviewInstructions:
          "Chỉnh sửa bản tóm tắt Markdown bên dưới. Các thay đổi sẽ thay thế kết quả Gemini hiển thị ở tab Toàn văn.",
        reviewPlaceholder:
          "Thêm Markdown đã tinh chỉnh để bệnh nhân và trợ lý có thể đọc.",
        markAsReviewed: "Đánh dấu đã xem",
        reviewOptionalLabel: "Bước tùy chọn",
        notReviewedYet: "Chưa được xem lại.",
        reviewStatusNotReviewed: "Chưa xem",
        reviewedByCareTeam: "Được đội ngũ chăm sóc xem lại",
        reprocessWithGemini: "Xử lý lại bằng Gemini",
        reprocessing: "Đang xử lý lại…",
        extractionDetails: "Chi tiết trích xuất",
        extractionModelLabel: "Mô hình",
        extractionLatencyLabel: "Độ trễ",
        extractionFileSizeLabel: "Kích thước tệp",
        extractionStrategyLabel: "Chiến lược",
        extractionReviewedLabel: "Trạng thái xem lại",
        manualReviewLabel: "Xem lại thủ công",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Hình ảnh Gemini",
        downloadOriginal: "Tải xuống bản gốc",
        addNotePlaceholder: "Thêm ghi chú hoặc quan sát...",
        contextOptional: "Bối cảnh (tùy chọn)",
        useSelectedText: "Sử dụng văn bản đã chọn",
        pasteExcerptPlaceholder:
          "Dán đoạn trích liên quan hoặc để Polaris ghi lại một điểm nổi bật.",
        maxCharacters:
          "Tối đa 500 ký tự. Lựa chọn được lưu cùng với ghi chú của bạn.",
        saving: "Đang lưu...",
        saveNote: "Lưu ghi chú",
        notesAndHighlights: "Ghi chú & điểm nổi bật",
        noAnnotations:
          "Chưa có chú thích nào. Ghi lại những điểm chính hoặc câu hỏi để thảo luận với nhóm chăm sóc của bạn.",
        added: "Đã thêm",
        documentMetadata: "Siêu dữ liệu tài liệu",
        operationalDetails: "Chi tiết hoạt động và theo dõi.",
        priority: "ưu tiên",
        version: "v{version}",
        uploadedLabel: "Đã tải lên",
        checksum: "Tổng kiểm tra",
        lastUpdate: "Cập nhật lần cuối",
        archived: "Đã lưu trữ",
        downloadOriginalButton: "Tải xuống bản gốc",
        openInNewTab: "Mở trong tab mới",
        documentDetails: "Chi tiết tài liệu",
        titleLabel: "Tiêu đề",
        titlePlaceholder: "ví dụ: báo cáo MRI",
        documentTypeLabel: "Loại tài liệu",
        documentTypePlaceholder:
          "Kết quả xét nghiệm, hình ảnh, giấy giới thiệu...",
        saveChanges: "Lưu thay đổi",
        retryIngestion: "Thử lại quá trình nhập liệu",
        jobStatus: {
          completed: "Hoàn thành",
          failed: "Thất bại",
          canceled: "Đã hủy",
          needsManualReview: "Cần xem xét thủ công",
          queued: "Đang chờ trong hàng đợi",
          processing: "Đang xử lý...",
          contentIngestion: "Đang nhập nội dung...",
          geminiExtraction: "Đang trích xuất Gemini...",
          structuredExtraction: "Đang trích xuất có cấu trúc...",
          entityPersistence: "Đang lưu trữ thực thể...",
        },
        requeuing: "Đang xếp hàng lại...",
        retryIngestionDescription:
          "Gửi lại tài liệu này vào hàng đợi nhập liệu. Sử dụng nếu nó bị kẹt trong quá trình xử lý hoặc gần đây đã thất bại.",
        returnToStandardPriority: "Quay lại mức độ ưu tiên tiêu chuẩn",
        escalateToHighPriority: "Nâng lên mức độ ưu tiên cao",
        standardPriorityDescription:
          "Mức độ ưu tiên tiêu chuẩn định tuyến tài liệu qua hàng đợi xử lý hàng loạt thông thường.",
        highPriorityDescription:
          "Mức độ ưu tiên cao sẽ chuyển tài liệu đến hàng đợi ưu tiên.",
        updating: "Đang cập nhật...",
        dangerZone: "Vùng nguy hiểm",
        dangerZoneDescription:
          "Xóa sẽ xóa tài liệu này và các thông tin chi tiết liên quan.",
        deleteDocument: "Xóa tài liệu",
        deleteDocumentTitle: "Xóa tài liệu này?",
        deleteDocumentDescription:
          "Hành động này không thể hoàn tác. Tệp gốc, chú thích và thông tin chi tiết của AI sẽ bị xóa.",
        cancel: "Hủy",
        delete: "Xóa",
        deleting: "Đang xóa...",
        aiInsight: "Thông tin chi tiết của AI",
        summariesGenerated:
          "Tóm tắt được tạo từ nội dung tài liệu được làm phong phú.",
        notProcessed: "Tài liệu này chưa được trợ lý xử lý.",
        tokensProcessedLabel: "Mã thông báo đã xử lý: {count}",
        processingHistory: "Lịch sử xử lý",
        queueAttempts:
          "Số lần thử trong hàng đợi, số lần thử lại và thông tin lỗi.",
        noJobs: "Chưa có công việc nào được ghi lại cho tài liệu này.",
        queued: "Đã xếp hàng",
        status: "Trạng thái",
        attempts: "Số lần thử",
        completed: "Đã hoàn thành",
        error: "Lỗi",
        extractedEntities: "Các thực thể được trích xuất",
        structuredValues:
          "Các giá trị có cấu trúc được ghi lại trong quá trình phân tích.",
        noEntities: "Không có thực thể có cấu trúc nào được trích xuất.",
        type: "Loại",
        value: "Giá trị",
        confidence: "Độ tin cậy",
        revisionHistory: "Lịch sử sửa đổi",
        loggedActions:
          "Các hành động đã ghi và các sự kiện phiên bản cho tài liệu này.",
        exportAudit: "Xuất kiểm toán (CSV)",
        noRevisions: "Chưa có sự kiện sửa đổi nào được ghi lại.",
      },
      list: {
        error: {
          title: "Đã xảy ra lỗi khi tải danh sách tài liệu.",
          retryLabel: "Thử lại",
        },
        filters: {
          all: "Tất cả",
          pending: "Đang chờ",
          processing: "Đang xử lý",
          manual_review: "Đánh giá thủ công",
          ready: "Hoàn tất",
          failed: "Thất bại",
          archived: "Đã lưu trữ",
        },
        table: {
          document: "Tài liệu",
          status: "Trạng thái",
          priority: "Ưu tiên",
          uploaded: "Thời gian tải lên",
          queueStatus: "Trạng thái hàng chờ",
          summary: "Tóm tắt",
          aiStatus: "Trạng thái AI",
          queueStatusNoJobs: "Không có tác vụ nào đang chờ",
          queueStatusWaitingTemplate: "Đang chờ phân tích từ {time}",
          queueStatusNotAvailable: "không có",
          summaryAwaiting: "Đang chờ tóm tắt từ AI",
          aiInsight: "Thông tin AI",
          documentUntitled: "Tài liệu chưa có tiêu đề",
          documentUnknownType: "Loại không xác định",
          mobileViewDetails: "Xem chi tiết",
          mobileDownload: "Tải xuống",
          mobileShowingTemplate: "Đang hiển thị {count} tài liệu",
        },
        empty: {
          message:
            "Không có tài liệu nào khớp với bộ lọc hiện tại. Hãy thử chọn trạng thái khác.",
        },
        rowActions: {
          ariaLabel: "Mở menu thao tác với tài liệu",
          viewDetails: "Xem chi tiết",
          downloadOriginal: "Tải xuống bản gốc",
          delete: "Xóa",
          confirmTitle: "Xóa tài liệu này?",
          confirmDescription:
            "Thao tác này sẽ xóa tài liệu và tất cả dữ liệu liên quan, bao gồm sự kiện trên dòng thời gian, chỉ số sinh học, thông tin AI, ghi chú và các bản tóm tắt được lưu sẵn. Hành động này không thể hoàn tác.",
          confirmCancel: "Hủy",
          confirmDelete: "Xóa",
          confirmDeleting: "Đang xóa…",
          toastDeleted: "Đã xóa tài liệu.",
        },
      },
    },
    assistant: {
      breadcrumb: "Trợ lý",
      heroTitle: "Không gian Trợ lý AI",
      heroDescription:
        "Tiếp tục hội thoại, sử dụng gợi ý nhanh và nhận phản hồi AI thời gian thực với khả năng nhận biết ngữ cảnh thông minh.",
      sidebar: {
        title: "Hội thoại",
        description: "Quay lại chủ đề cũ hoặc bắt đầu mới.",
        newChatAria: "Bắt đầu trò chuyện mới",
        empty:
          "Chưa có cuộc hội thoại nào. Bắt đầu trò chuyện mới để khởi đầu hành trình cùng AI.",
      },
      header: {
        newConversation: "Cuộc hội thoại mới",
        updatedAgo: "Cập nhật {distance}",
        readyFirstMessage: "Sẵn sàng cho tin nhắn đầu tiên",
        messagesCount: "{count} tin nhắn",
      },
      input: {
        placeholder:
          "Hỏi trợ lý về tóm tắt, bước tiếp theo, hoặc thông tin chi tiết...",
      },
      toasts: {
        sendFailed: "Gửi tin nhắn thất bại. Vui lòng thử lại.",
        selectConversation: "Chọn một cuộc hội thoại trước khi gửi tin nhắn.",
        waitStreaming: "Vui lòng đợi phản hồi hiện tại hoàn tất.",
      },
      stats: {
        online: "Trực tuyến & Sẵn sàng",
        idle: "Nhàn rỗi",
        prompts: "Câu hỏi",
        responses: "Phản hồi",
        thisWeek: "tuần này",
        flagged: "Đã gắn cờ",
        biomarkers: "chỉ số",
        latestDoc: "Tài liệu mới:",
        untitled: "Không tiêu đề",
        nextEvent: "Sự kiện tiếp:",
        onDate: "vào",
      },
      empty: {
        title: "Bắt đầu cuộc trò chuyện",
        description:
          "Hỏi về tài liệu của bạn, chuẩn bị cho các lần thăm khám, hoặc yêu cầu tóm tắt cho nhóm hỗ trợ. Trợ lý AI luôn sẵn sàng hỗ trợ bạn trên mọi bước đường.",
        features: {
          documentAnalysis: "Phân tích tài liệu",
          visitPreparation: "Chuẩn bị thăm khám",
          healthSummaries: "Tóm tắt sức khỏe",
          biomarkerInsights: "Thông tin chỉ số sinh học",
        },
      },
    },
    messages: {
      breadcrumb: "Tin nhắn",
      pageTitle: "Tin nhắn bảo mật",
      pageDescriptionPatient: "Trao đổi an toàn với nhóm hỗ trợ của bạn.",
      pageDescriptionCaregiver: "Trao đổi an toàn với bệnh nhân của bạn.",
      threadsTitle: "Hội thoại",
      emptyThreads: {
        title: "Chưa có tin nhắn",
        descriptionPatient:
          "Bắt đầu bằng cách mời một thành viên nhóm hỗ trợ vào vòng tròn chăm sóc của bạn.",
        descriptionCaregiver:
          "Chờ bệnh nhân mời bạn tham gia nhóm hỗ trợ của họ.",
      },
      selectThread: {
        title: "Chọn một cuộc hội thoại",
        description: "Chọn từ danh sách để xem tin nhắn.",
      },
      threadItem: {
        noMessages: "Chưa có tin nhắn",
      },
      input: {
        label: "Nhập tin nhắn",
        placeholder: "Nhập tin nhắn... (Cmd/Ctrl + Enter để gửi)",
        shortcutHint: "Nhấn Cmd/Ctrl + Enter để gửi",
        sendAria: "Gửi tin nhắn",
      },
      toasts: {
        sent: "Đã gửi tin nhắn",
        sentLive: "Gửi tin nhắn thành công",
        sendFailed: "Gửi tin nhắn thất bại",
      },
    },
    caregivers: {
      breadcrumb: "Nhóm hỗ trợ",
      pageTitle: "Nhóm hỗ trợ của tôi",
      pageDescriptionTemplate:
        "{name}, mời người thân hoặc bạn bè truy cập dữ liệu sức khỏe của bạn một cách an toàn. Bạn kiểm soát ai xem gì và có thể thu hồi quyền truy cập bất cứ lúc nào.",
      invite: {
        title: "Mời thành viên Nhóm hỗ trợ",
        description:
          "Gửi email mời. Họ sẽ cần tạo tài khoản hoặc đăng nhập để chấp nhận.",
        form: {
          emailLabel: "Email",
          emailPlaceholder: "hotro@example.com",
          relationshipLabel: "Mối quan hệ (tùy chọn)",
          relationshipPlaceholder: "Mẹ, vợ/chồng, bạn bè...",
          sendButton: "Gửi lời mời",
        },
      },
      empty: {
        title: "Chưa có thành viên nhóm hỗ trợ",
        description:
          "Mời ai đó hỗ trợ bạn bằng cách chia sẻ dữ liệu sức khỏe một cách an toàn.",
      },
      active: {
        title: "Nhóm hỗ trợ đang hoạt động ({count})",
        description:
          "Những thành viên này đã chấp nhận và có thể truy cập dữ liệu của bạn.",
      },
      pending: {
        title: "Lời mời đang chờ ({count})",
        description: "Đang chờ thành viên nhóm hỗ trợ chấp nhận lời mời.",
      },
      revoked: {
        title: "Đã thu hồi quyền truy cập ({count})",
      },
      card: {
        access: {
          canEditTitle: "Có thể chỉnh sửa",
          canEditDescription:
            "Thành viên này có thể thêm hoặc sửa dữ liệu của bạn.",
          viewOnlyTitle: "Chỉ xem",
          viewOnlyDescription:
            "Thành viên này chỉ có thể xem cập nhật, không thể chỉnh sửa.",
          editToggleLabel: "Quyền chỉnh sửa",
          editToggleAriaEnable: "Bật quyền chỉnh sửa cho {name}",
          editToggleAriaDisable: "Tắt quyền chỉnh sửa cho {name}",
        },
        meta: {
          invited: "Đã mời {time}",
          accepted: "Đã chấp nhận {time}",
          revoked: "Đã thu hồi {time}",
        },
        revokeButton: "Thu hồi quyền",
        sendingInvitation: "Đang gửi lời mời...",
        pending: "đang chờ",
        status: {
          pending: "Đang chờ",
          accepted: "Đã chấp nhận",
          revoked: "Đã thu hồi",
        },
      },
      toasts: {
        inviteSent: "Đã gửi lời mời",
        accessRevoked: "Đã thu hồi quyền truy cập",
        permissionsUpdated: "Đã cập nhật quyền hạn nhóm hỗ trợ",
      },
    },
    patients: {
      breadcrumb: "Bệnh nhân của tôi",
      pageTitle: "Bệnh nhân của tôi",
      pageDescriptionTemplate:
        "{name}, bạn có quyền truy cập an toàn vào dữ liệu sức khỏe của những bệnh nhân đã mời bạn. Bạn có thể xem hồ sơ sức khỏe và trao đổi qua tin nhắn bảo mật.",
      empty: {
        title: "Chưa có bệnh nhân",
        description:
          "Chờ bệnh nhân mời bạn vào nhóm hỗ trợ. Khi họ chấp nhận, bạn sẽ thấy họ ở đây.",
      },
      active: {
        title: "Bệnh nhân đang theo dõi ({count})",
        description:
          "Bạn có quyền truy cập dữ liệu sức khỏe và tin nhắn của những bệnh nhân này.",
      },
      pending: {
        title: "Lời mời đang chờ ({count})",
        description: "Những bệnh nhân này đã mời bạn nhưng bạn chưa chấp nhận.",
      },
      card: {
        relationshipPrefix: "Mối quan hệ: {relationship}",
        status: {
          pending: "Đang chờ",
          accepted: "Đã chấp nhận",
          revoked: "Đã thu hồi",
        },
        meta: { invited: "Đã mời {time}", accepted: "Đã chấp nhận {time}" },
        actions: {
          message: "Nhắn tin",
          acceptInvitation: "Chấp nhận lời mời",
        },
        pending: "đang chờ",
      },
    },
    timeline: {
      breadcrumb: "Dòng thời gian",
      pageTitle: "Dòng thời gian sức khỏe",
      pageDescription:
        "Chế độ xem theo trình tự thời gian về hành trình sức khỏe của bạn, bao gồm các sự kiện chính, tài liệu và các mốc quan trọng.",
      dateRange: {
        all: "Toàn thời gian",
        last3m: "3 tháng gần đây",
        last6m: "6 tháng gần đây",
        last1y: "1 năm gần đây",
      },
      dateAgo: {
        today: "Hôm nay",
        daysAgoTemplate: "{count} ngày trước",
      },
      moreEventsTemplate: "+{count} sự kiện nữa",
      eventTypes: {
        milestone: "Mốc quan trọng",
        document: "Tài liệu",
        biomarker: "Chỉ số sinh học",
        appointment: "Cuộc hẹn",
        treatment: "Điều trị",
        alert: "Cảnh báo",
        medication: "Thuốc",
        diagnosis: "Chẩn đoán",
        test: "Xét nghiệm",
        scan: "Chụp chiếu",
        consultation: "Tư vấn",
        surgery: "Phẫu thuật",
      },
      status: {
        completed: "Hoàn tất",
        pending: "Đang chờ",
        cancelled: "Đã hủy",
        upcoming: "Sắp diễn ra",
      },
      severity: {
        low: "Thấp",
        medium: "Trung bình",
        high: "Cao",
      },
      filters: {
        label: "Lọc sự kiện",
        placeholder: "Lọc theo loại sự kiện",
        allEvents: "Tất cả sự kiện",
      },
      views: { enhanced: "Chế độ Nâng cao", classic: "Chế độ Cổ điển" },
      showingCount: "Đang hiển thị {filtered} trên {total} sự kiện.",
      actions: { print: "In Dòng thời gian", exportCsv: "Xuất CSV" },
      empty:
        "Không có sự kiện nào phù hợp với bộ lọc này. Dòng thời gian sẽ tự động cập nhật khi bạn thêm tài liệu và thông tin sức khỏe khác.",
      group: { unscheduled: "Chưa lên lịch" },
      event: { sourceLinked: "Nguồn: Tài liệu liên kết" },
      csv: {
        headers: {
          date: "Ngày",
          type: "Loại",
          title: "Tiêu đề",
          description: "Mô tả",
          documentId: "ID Tài liệu",
        },
      },
    },
    selfReports: {
      breadcrumb: "Báo cáo tự thân",
      pageTitle: "Ghi chú tự báo cáo",
      pageDescription:
        "Triệu chứng hàng ngày, cập nhật sức khỏe và ghi chú cá nhân.",
      filter: {
        label: "Lọc báo cáo",
        placeholder: "Lọc theo danh mục",
        all: "Tất cả danh mục",
      },
      empty:
        "Không có báo cáo nào cho bộ lọc này. Thêm ghi chú mới để cập nhật cho trợ lý.",
      list: { symptom: "Triệu chứng: {value}", severity: "Mức độ: {value}" },
      dialog: {
        trigger: "Thêm ghi chú",
        title: "Thêm báo cáo tự thân",
        description:
          "Ghi lại cập nhật nhanh để trợ lý và nhóm chăm sóc có thể theo dõi xu hướng giữa các lần khám.",
        form: {
          categoryLabel: "Danh mục",
          categoryPlaceholder: "ví dụ: triệu chứng, tâm trạng",
          categorySuggestionsLabel: "Danh mục gợi ý",
          categorySuggestions: {
            symptom: "Triệu chứng",
            mood: "Tâm trạng",
            medication: "Thuốc",
            treatment: "Điều trị",
            sleep: "Giấc ngủ",
            energy: "Năng lượng",
          },
          recordedLabel: "Ghi nhận lúc",
          symptomLabel: "Triệu chứng (tùy chọn)",
          symptomPlaceholder: "Có gì thay đổi?",
          severityLabel: "Mức độ",
          severityPlaceholder: "Chọn mức độ",
          notesLabel: "Ghi chú",
          notesPlaceholder:
            "Chia sẻ những gì bạn nhận thấy, cảm giác của bạn hoặc bất cứ điều gì đáng lưu ý.",
          saveButton: "Lưu ghi chú",
          saving: "Đang lưu...",
          cancel: "Hủy",
        },
      },
      toasts: {
        saved: "Đã lưu báo cáo.",
        saveError: "Không thể lưu ghi chú. Vui lòng thử lại.",
        invalid: "Kiểm tra các trường được đánh dấu và thử lại.",
      },
    },
    trials: {
      breadcrumb: "Thử nghiệm lâm sàng",
      pageTitle: "Khám phá thử nghiệm lâm sàng",
      pageDescriptionTemplate:
        "{name}, các kết quả này kết hợp đề xuất từ Polaris với nghiên cứu chuyên sâu. Xem xét tính đủ điều kiện, áp dụng bộ lọc và tạo tóm tắt để chia sẻ một cách tự tin.",
      matching: {
        title: "Công cụ ghép thử nghiệm lâm sàng",
        statusLabels: {
          pending: "Đang chờ",
          queued: "Trong hàng đợi",
          processing: "Đang xử lý",
          completed: "Hoàn tất",
          failed: "Thất bại",
          idle: "Chưa khởi chạy",
        },
        descriptions: {
          recently: "gần đây",
          completed: "Lần chạy gần nhất hoàn tất {time}.",
          failed: "Lần thử gần nhất ({time}) thất bại.",
          failedWithError: "Lần thử gần nhất ({time}) thất bại: {error}",
          processing: "Hệ thống đang ghép thử nghiệm — có thể mất vài phút.",
          queued: "Đang chờ hàng đợi xử lý yêu cầu ghép mới nhất.",
          idle: "Hãy chạy ghép thử nghiệm để tạo gợi ý phù hợp.",
        },
        matches: {
          singular: "{count} thử nghiệm được lưu từ lần chạy gần nhất.",
          plural: "{count} thử nghiệm được lưu từ lần chạy gần nhất.",
          none: "Chưa có thử nghiệm nào được lưu.",
        },
        updatedLabel: "Cập nhật {time}",
        assessment: {
          label: "Mức độ đánh giá",
          descriptionTemplate:
            "Chúng tôi sẽ đánh giá kỹ {limit} thử nghiệm đầu tiên (tối đa {max}). {hint}",
          selectAria: "Bộ chọn mức độ đánh giá",
          placeholder: "Chọn mức độ",
          optionTemplate: "Top {count} thử nghiệm",
          hints: {
            fastest: "Nhanh nhất (~15s).",
            balanced: "Cân bằng (~30-45s).",
            deeper: "Sâu hơn (~1 phút).",
            thorough: "Toàn diện (~2+ phút).",
          },
        },
        buttons: {
          running: "Đang ghép...",
          rerun: "Chạy lại ghép",
          start: "Bắt đầu ghép",
        },
        paymentRequiredToast:
          "Nạp thêm tín dụng để chạy ghép thử nghiệm hoặc đánh giá.",
      },
      empty: {
        title: "Đang tìm kiếm thử nghiệm phù hợp",
        description:
          "Khi Polaris phân tích hồ sơ sức khỏe của bạn, các thử nghiệm lâm sàng tiềm năng phù hợp với hồ sơ độc nhất của bạn sẽ xuất hiện tại đây.",
        ctaLabel: "Quay lại tài liệu",
      },
      wizard: {
        eligibility: {
          title: "Đánh giá tính đủ điều kiện",
          description:
            "Xem lại các kết quả phù hợp nhất và kiểm tra mức độ tương thích với hồ sơ của bạn.",
        },
        filters: {
          title: "Lọc & Chọn lọc",
          description:
            "Sử dụng bộ lọc như địa điểm và giai đoạn thử nghiệm để thu hẹp danh sách.",
        },
        share: {
          title: "Chia sẻ tóm tắt",
          description:
            "Tạo bản tóm tắt có thể chia sẻ cho bác sĩ hoặc nhóm hỗ trợ của bạn.",
        },
      },
      hero: {
        title: "Trình hướng dẫn khám phá thử nghiệm",
        descriptionTemplate:
          "{name}, các kết quả này kết hợp đề xuất từ Polaris với nghiên cứu chuyên sâu. Xem xét tính đủ điều kiện, áp dụng bộ lọc và tạo tóm tắt để chia sẻ một cách tự tin.",
      },
      eligibility: {
        headerTitle: "Kết quả phù hợp nhất",
        headerDescriptionTemplate:
          "Polaris đã phân tích {total} thử nghiệm và làm nổi bật những kết quả phù hợp nhất dựa trên hồ sơ sức khỏe của bạn.",
        continueToFilters: "Tiếp tục đến bộ lọc",
        labels: {
          location: "Địa điểm",
          score: "Điểm số",
          matchedCriteria: "Tiêu chí phù hợp",
          noCriteria: "Không có tiêu chí được liệt kê",
          nextSteps: "Bước tiếp theo / Thiếu thông tin",
          nothingOutstanding: "Không có vấn đề tồn đọng",
          matchedOn: "Đã khớp {time}",
        },
        infoTitle: "Cách Polaris chấm điểm",
        infoDescription:
          "Hệ thống chấm điểm dựa trên chỉ số sinh học, giai đoạn bệnh, các liệu pháp trước đây và địa điểm. Các thử nghiệm có điểm cao thường rất phù hợp và có thể chỉ cần thêm vài chi tiết để xác nhận đủ điều kiện.",
        badge: {
          recommendation: "Đề xuất từ Polaris",
          research: "Nghiên cứu chuyên sâu",
        },
        statusUnknown: "Trạng thái không xác định",
      },
      filterBar: {
        country: "Quốc gia",
        decision: "Quyết định",
        phase: "Giai đoạn",
        copySelected: "Sao chép đã chọn ({count})",
        showingTemplate: "{count} thử nghiệm lâm sàng",
      },
      grouping: {
        targeted: "Liệu pháp nhắm trúng đích",
        immunotherapy: "Liệu pháp miễn dịch",
        cell: "Liệu pháp tế bào",
        other: "Thử nghiệm khác",
      },
      filters: {
        headerTitle: "Lọc & Chọn lọc",
        subtextTemplate:
          "Đang hiển thị {shown} trên {total} kết quả. Chọn các thử nghiệm bạn muốn đưa vào bản tóm tắt chia sẻ.",
        recruitingFocus: "Tập trung vào {count} thử nghiệm đang tuyển người.",
        recruitingDisabled:
          "Hiển thị mọi trạng thái, kể cả thử nghiệm đã đóng.",
        actions: {
          selectAllFiltered: "Chọn tất cả",
          clearSelection: "Xóa lựa chọn",
          continueToShare: "Tiếp tục để chia sẻ",
        },
        groups: {
          location: "Địa điểm",
          decision: "Quyết định",
          status: "Trạng thái",
          all: "Tất cả",
          recruiting: "Đang tuyển",
          statusHint:
            'Bộ lọc "Đang tuyển" ưu tiên các thử nghiệm vẫn nhận người tham gia.',
        },
        card: {
          sourceRecommendation: "Đề xuất",
          sourceResearch: "Nghiên cứu sâu",
          statusUnknown: "Trạng thái không xác định",
          phasePrefix: "Giai đoạn {phase}",
          remote: "Từ xa",
          scoreLabel: "Điểm {score}",
          lastAssessed: "Đánh giá gần nhất {time}",
          origin: "Nguồn: {origin}",
          includeInSummary: "Đưa vào tóm tắt",
          selected: "Đã chọn",
          addToSummary: "Thêm vào tóm tắt",
        },
        empty:
          "Không có thử nghiệm nào phù hợp với bộ lọc hiện tại. Hãy thử mở rộng tiêu chí.",
      },
      share: {
        headerTitle: "Tóm tắt chia sẻ",
        headerDescription:
          "Chọn các thử nghiệm để làm nổi bật và tạo bản tóm tắt sẵn sàng sao chép cho nhóm hỗ trợ hoặc bác sĩ lâm sàng.",
        actions: {
          back: "Quay lại",
          preparing: "Đang chuẩn bị...",
          copySummary: "Sao chép tóm tắt ({count})",
        },
        info: {
          title: "Tại sao nên chia sẻ tóm tắt này?",
          description:
            "Bản tóm tắt này tập hợp các điểm nổi bật của thử nghiệm, điểm đủ điều kiện và chi tiết quan trọng để nhóm chăm sóc của bạn có thể hành động nhanh chóng. Bạn cũng có thể đưa tóm tắt này cho Trợ lý Polaris để được giúp đỡ về các bước tiếp theo.",
          openAssistant: "Mở không gian trợ lý",
        },
        selectedTrials: "Thử nghiệm đã chọn",
        adjustFilters:
          "Điều chỉnh bộ lọc để xem thêm thử nghiệm có thể đưa vào tóm tắt.",
        summaryPreview: "Xem trước tóm tắt",
        readyBadge: "Sẵn sàng chia sẻ",
        placeholder:
          "Chọn thử nghiệm và nhấn “Sao chép tóm tắt” để tạo nội dung chia sẻ.",
        toasts: {
          copied: "Đã sao chép tóm tắt vào bộ nhớ tạm.",
          readyTitle: "Tóm tắt đã sẵn sàng",
          readyDescription: "Sao chép thủ công từ bản xem trước bên dưới.",
          selectAtLeastOne: "Chọn ít nhất một thử nghiệm để bao gồm.",
        },
      },
      detailModal: {
        title: "Chi tiết thử nghiệm",
        viewOnCtGov: "Xem trên ClinicalTrials.gov",
        close: "Đóng",
        sections: {
          overview: "Tổng quan",
          eligibility: "Đánh giá tính đủ điều kiện",
          criteria: "Tiêu chí phù hợp",
          missingInfo: "Thông tin còn thiếu",
          whyFit: "Vì sao có thể phù hợp",
          doubleCheck: "Cần kiểm tra thêm",
          participation: "Những điều cần biết khi tham gia",
          nextSteps: "Bước tiếp theo",
        },
        labels: {
          nctId: "Mã NCT",
          title: "Tiêu đề",
          status: "Trạng thái",
          phase: "Giai đoạn",
          location: "Địa điểm",
          sponsor: "Nhà tài trợ",
          decision: "Quyết định",
          rationale: "Lý do",
          matchLevel: "Mức độ phù hợp",
          score: "Điểm số",
          matchedOn: "Đã khớp vào",
          source: "Nguồn",
          origin: "Ghép qua",
          none: "Không có",
          notSpecified: "Không xác định",
          matchedCriteria: "Tiêu chí phù hợp",
          therapyFocus: "Loại liệu pháp",
          therapyFocusUnknown: "Chưa xác định loại liệu pháp",
          needsClarification: "Cần làm rõ",
          matchStrength: "Mức độ phù hợp",
          matchedUnknown: "Không rõ thời gian khớp",
        },
        summary: {
          title: "Tóm tắt",
          description:
            "Thông tin chính để chia sẻ với người chăm sóc hoặc bác sĩ.",
        },
        buttons: {
          rerun: "Chạy lại đánh giá",
          assessing: "Đang đánh giá...",
        },
        notes: {
          safety:
            "Nội dung này chỉ mang tính tham khảo. Hãy xác nhận tính đủ điều kiện và lịch trình với đội ngũ y tế và điều phối viên thử nghiệm.",
          focus:
            "Chúng tôi ưu tiên các thử nghiệm về liệu pháp nhắm trúng đích, miễn dịch và liệu pháp tế bào. Hãy chạy lại nếu có hồ sơ hoặc biomarker mới.",
        },
        fallbacks: {
          rationale:
            "Tóm tắt về tính đủ điều kiện sẽ hiển thị tại đây khi đánh giá hoàn tất.",
          noMissing:
            "Không có điểm thiếu. Đội ngũ y tế của bạn có thể xác nhận tính đủ điều kiện cuối cùng.",
        },
        therapyFocus: {
          targeted: "Ưu tiên liệu pháp nhắm trúng đích",
          immunotherapy: "Ưu tiên liệu pháp miễn dịch",
          cell: "Ưu tiên liệu pháp tế bào",
        },
      },
    },
    guidelines: {
      breadcrumb: "Phác đồ điều trị",
      pageTitle: "Phân tích phác đồ chuẩn",
      pageDescription:
        "Polaris đối chiếu kế hoạch điều trị của bạn với các hướng dẫn lâm sàng uy tín (như NCCN) để tạo ra bảng điểm hành động. Điều này giúp bạn hiểu rõ mức độ tuân thủ phác đồ và những điểm cần thảo luận thêm với bác sĩ.",
      empty: {
        title: "Sẵn sàng phân tích phác đồ",
        description:
          "Khi bạn thêm nhiều hồ sơ sức khỏe hơn, Polaris sẽ so sánh kế hoạch chăm sóc của bạn với các hướng dẫn lâm sàng đã được thiết lập và cho bạn thấy mức độ phù hợp.",
        cta: "Tải lên tài liệu",
      },
      header: {
        badgePending: "đang chờ phân tích",
        updated: "Cập nhật {time}",
        ringAverageLabel: "Mức độ phù hợp trung bình",
        ringAverageCaption: "Điểm trung bình: {avg}/100",
        aligned: "phù hợp",
        partial: "một phần",
        needsAttention: "cần chú ý",
      },
      howItWorks: {
        title: "Phân tích hoạt động như thế nào",
        description:
          "Chúng tôi so sánh các liệu pháp, chỉ số sinh học và kế hoạch theo dõi được ghi lại của bạn với lộ trình lâm sàng tiêu chuẩn cho tình trạng của bạn. Bảng điểm làm nổi bật những gì đang đi đúng hướng, những gì hoàn thành một phần và phần nào của hướng dẫn có thể cần thảo luận với bác sĩ.",
        badges: {
          nccn: "Tham chiếu NCCN",
          sourced: "Nguồn từ tài liệu",
          readyToShare: "Sẵn sàng chia sẻ",
        },
        actions: {
          askAssistant: "Hỏi trợ lý",
          askAssistantToastTitle: "Trợ lý đã sẵn sàng",
          askAssistantToastDesc:
            "Yêu cầu trợ lý đi sâu vào hướng dẫn nào và nó sẽ soạn thảo các điểm thảo luận.",
          reviewDocuments: "Xem lại tài liệu nguồn",
          restart: "Khởi động lại phân tích",
          restartPending: "Đang khởi động lại...",
          restartToastTitle: "Đã yêu cầu khởi động lại",
          restartToastDescription:
            "Chúng tôi đang xây dựng lại bảng điểm NCCN. Hãy làm mới trang sau một chút để xem kết quả cập nhật.",
          restartToastErrorTitle: "Khởi động lại thất bại",
          restartToastErrorDescription:
            "Không thể khởi động lại phân tích hướng dẫn. Vui lòng thử lại sau hoặc liên hệ hỗ trợ.",
        },
      },
      card: {
        alignmentLabel: "Mức độ phù hợp",
        updated: "Cập nhật {time}",
        sections: {
          summary: "Tóm tắt",
          recommendations: "Khuyến nghị",
          gaps: "Khoảng trống cần giải quyết",
          education: "Thông tin giáo dục",
        },
        statusPending: "trạng thái chờ",
        status: {
          analysisFailed: "Phân tích thất bại",
          initializing: "Đang khởi tạo...",
          loadingContext: "Đang tải ngữ cảnh bệnh nhân...",
          analyzingCompliance: "Đang phân tích tuân thủ...",
          pending: "Đang chờ xử lý...",
        },
        alignmentScore: "Điểm phù hợp: {score} / 100",
      },
      selection: {
        step1Title: "Bước 1: Chọn phác đồ",
        step1Description:
          "Chọn một hướng dẫn lâm sàng NCCN để phân tích kế hoạch chăm sóc của bạn.",
        getSuggestions: "Nhận gợi ý từ AI",
        getSuggestionsLoading: "Đang lấy gợi ý từ AI...",
        dividerLabel: "hoặc",
        browseAllLabelTemplate: "Xem tất cả phác đồ ({count})",
        previousAnalysesTitle: "Các lần phân tích trước",
        previousAnalysesAnalyzedTemplate: "Đã phân tích {time}",
        selectedGuidelineTitle: "Phác đồ đã chọn",
        changeButtonLabel: "Thay đổi",
        step2Title: "Bước 2: Chạy phân tích",
        step2DescriptionTemplate:
          "Phân tích kế hoạch chăm sóc của bạn so với phác đồ NCCN {guideline}.",
        runAnalysis: "▶ Chạy phân tích",
        runAnalysisLoading: "Đang bắt đầu phân tích...",
        dialog: {
          title: "Phác đồ được AI gợi ý",
          description: "Dựa trên tài liệu y khoa và hồ sơ sức khỏe của bạn",
          analyzing: "Đang phân tích dữ liệu sức khỏe của bạn...",
          errorHint:
            "Hãy tải lên tài liệu y khoa hoặc đợi xử lý xong rồi thử lại.",
          confidenceLabel: "Độ tin cậy:",
          select: "Chọn",
          cancel: "Hủy",
          browseAll: "Xem tất cả phác đồ",
          emptyLoading: "Đang tạo gợi ý từ AI...",
          emptyNoSuggestions:
            "Chưa có gợi ý nào. Vui lòng tải lên tài liệu y khoa trước.",
          paymentRequiredToast:
            "Nạp thêm tín dụng để tiếp tục sử dụng gợi ý AI.",
          paymentRequiredMessage: "Bạn cần có tín dụng để nhận gợi ý AI.",
        },
        toasts: {
          guidelineSelectedTemplate: "Đã chọn: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "Đang phân tích",
        inProgressDescriptionFallback:
          "Đang xử lý phân tích phác đồ của bạn...",
        reportTitle: "Báo cáo chiến lược 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Chạy lại phân tích",
        tabs: {
          overview: "Tổng quan",
          diagnosis: "Chẩn đoán",
          treatment: "Điều trị",
          toxicity: "An toàn",
          holistic: "Lối sống",
          questions: "Câu hỏi",
        },
        legacyBannerTitle: "Phát hiện định dạng phân tích cũ",
        legacyBannerDescription:
          'Phân tích này được tạo bằng định dạng cũ. Hãy bấm "Chạy lại phân tích" ở trên để tạo một báo cáo chiến lược toàn diện 360°, với các phần chi tiết về chẩn đoán, điều trị, an toàn và nhiều hơn nữa.',
        legacyBannerUpgradeButton: "Nâng cấp lên báo cáo toàn diện",
      },
      progress: {
        title: "Phân tích hướng dẫn",
        stageLabel: "Tiến độ giai đoạn",
        estimatedTime: "Thường mất khoảng 30-60 giây.",
        takingLonger:
          "Việc này đang mất nhiều thời gian hơn bình thường. Vui lòng đợi...",
        canLeave:
          "Vẫn đang xử lý. Bạn có thể rời khỏi trang này một cách an toàn.",
        retryAttemptTemplate: "Thử lại lần {current} / {max}",
        stages: {
          queued: {
            title: "Đang trong hàng chờ",
            description: "Phân tích của bạn sẽ bắt đầu sớm...",
          },
          preparing: {
            title: "Đang chuẩn bị",
            description: "Đang tải bối cảnh bệnh nhân và hồ sơ y tế...",
          },
          analyzing: {
            title: "Đang phân tích",
            description: "Đang so sánh kế hoạch chăm sóc với hướng dẫn NCCN...",
          },
          completed: {
            title: "Hoàn thành",
            description: "Báo cáo chiến lược 360° của bạn đã sẵn sàng.",
          },
          failed: {
            title: "Thất bại",
            description: "Không thể hoàn thành phân tích. Vui lòng thử lại.",
          },
        },
        errors: {
          generic:
            "Phân tích thất bại. Vui lòng thử lại hoặc liên hệ hỗ trợ nếu vấn đề tiếp tục.",
        },
      },
    },
    secondOpinionPage: {
      title: "Ý kiến thứ hai độc lập",
      description:
        "Yêu cầu một ý kiến thứ hai rõ ràng, dựa trên hướng dẫn NCCN để xem xét độ chắc chắn của chẩn đoán, phát hiện khoảng trống trong điều trị và phác thảo các bước tiếp theo phù hợp với trường hợp của bạn.",
      emptyTitle: "Chưa có phân tích phác đồ",
      emptyDescription:
        "Hãy chạy phân tích phác đồ trước để mở khóa tính năng ý kiến thứ hai.",
      section: {
        latestAnalysisTemplate: "Phân tích gần nhất {time}",
        inProgressTitle: "Đang tạo ý kiến thứ hai",
        inProgressDescriptionFallback: "Đang xử lý ý kiến thứ hai của bạn...",
        summaryHeading: "Tóm tắt phác đồ",
        defaultQuestionsHeading: "Câu hỏi lâm sàng mặc định",
        defaultQuestionsIntro:
          "Ý kiến thứ hai toàn diện của chúng tôi sẽ tự động đề cập đến:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Độ chắc chắn trong chẩn đoán:",
            description:
              "Có thiếu sót nào trong quá trình chẩn đoán hoặc xét nghiệm bổ sung nào cần được cân nhắc không?",
          },
          treatment: {
            title: "Mức độ phù hợp của điều trị:",
            description:
              "Kế hoạch điều trị hiện tại có phù hợp với các hướng dẫn NCCN mới nhất và bằng chứng lâm sàng hay không?",
          },
          alternatives: {
            title: "Lựa chọn thay thế:",
            description:
              "Có liệu pháp khác được phác đồ khuyến nghị hoặc thử nghiệm lâm sàng nào nên được xem xét hay không?",
          },
          biomarkers: {
            title: "Cơ hội dựa trên biomarker:",
            description:
              "Dựa trên các biomarker hiện có, có liệu pháp nhắm trúng đích hoặc hướng tiếp cận y học chính xác nào cần cân nhắc hay không?",
          },
          gaps: {
            title: "Khoảng trống quan trọng:",
            description:
              "Những bước tiếp theo quan trọng nhất hoặc khoảng trống thông tin nào cần được lấp đầy?",
          },
        },
      },
      form: {
        summaryToggleLabel: "Thêm câu hỏi trọng tâm cụ thể (tùy chọn)",
        questionLabel: "Câu hỏi cụ thể của bạn",
        counterTemplate: "{count} / 500 ký tự",
        placeholder:
          "vd. Với kết quả chụp gần đây, chúng ta có nên cân nhắc chuyển sang liệu pháp kết hợp không?",
        helper:
          "Câu hỏi này sẽ được trả lời bổ sung ngoài các câu hỏi lâm sàng mặc định ở trên.",
        submitLabel: "Yêu cầu ý kiến thứ hai",
        submitQueuedLabel: "Đã đưa vào hàng đợi",
        queuedHelper:
          "Chúng tôi sẽ thông báo khi báo cáo sẵn sàng (thường trong 2–5 phút).",
      },
      list: {
        noOpinionYet: "Chưa có ý kiến thứ hai nào được tạo cho phác đồ này.",
      },
      toasts: {
        queuedTitle: "Đã gửi yêu cầu ý kiến thứ hai",
        queuedDescriptionTemplate:
          "{guideline} sẽ được cập nhật trong vài phút.",
        errorTitle: "Không thể đưa yêu cầu ý kiến thứ hai vào hàng đợi",
        paymentRequired: "Nạp thêm tín dụng để yêu cầu ý kiến thứ hai.",
      },
      jobs: {
        title: "Các phiên xử lý ý kiến thứ hai gần đây",
        description: "Lịch sử xử lý cho 10 yêu cầu gần nhất",
        columns: {
          guideline: "Phác đồ",
          status: "Trạng thái",
          attempts: "Lần thử",
          queued: "Trong hàng đợi",
          completed: "Hoàn tất",
          error: "Lỗi",
        },
      },
      progress: {
        title: "Phân tích ý kiến thứ hai",
        stageLabel: "Tiến độ giai đoạn",
        estimatedTime: "Điều này thường mất 1–2 phút.",
        takingLonger: "Điều này đang mất lâu hơn dự kiến. Vui lòng đợi...",
        canLeave:
          "Vẫn đang xử lý. Bạn có thể rời khỏi trang này một cách an toàn.",
        retryAttemptTemplate: "Thử lại lần {current} / {max}",
        unknownGuideline: "Phân tích hướng dẫn",
        stages: {
          queued: {
            title: "Trong hàng đợi",
            description: "Phân tích ý kiến thứ hai của bạn sẽ bắt đầu ngay...",
          },
          loadingAnalysis: {
            title: "Đang tải phân tích",
            description:
              "Đang tải phân tích hướng dẫn và bối cảnh bệnh nhân...",
          },
          generatingOpinion: {
            title: "Đang tạo ý kiến",
            description:
              "Đang phân tích kế hoạch điều trị và tạo ra đánh giá lâm sàng độc lập...",
          },
          completed: {
            title: "Hoàn tất",
            description: "Báo cáo ý kiến thứ hai của bạn đã sẵn sàng.",
          },
          failed: {
            title: "Thất bại",
            description: "Không thể hoàn thành phân tích. Vui lòng thử lại.",
          },
        },
        errors: {
          generic:
            "Phân tích thất bại. Vui lòng thử lại hoặc liên hệ bộ phận hỗ trợ nếu sự cố tiếp tục.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Chợ dữ liệu",
      pageTitle: "Chợ đóng góp dữ liệu",
      pageDescriptionTemplate:
        "{name}, Polaris giúp bạn lựa chọn tham gia các nghiên cứu theo điều kiện của riêng mình. Xem các chiến dịch, quản lý sự đồng ý và theo dõi khoản chi trả ở một nơi.",
      empty: {
        title: "Chưa có chiến dịch đóng góp dữ liệu phù hợp",
        description:
          "Các chiến dịch nghiên cứu phù hợp sẽ xuất hiện tại đây khi Polaris có đủ dữ liệu có cấu trúc để khớp với hồ sơ của bạn.",
        cta: "Xem lại tài liệu",
      },
      header: { matches: "{count} active matches" },
      safety: {
        title: "Three-step safety",
        bullets: {
          consent: "Consent cockpit controls every share.",
          payout: "Transparent payout statuses.",
          exports: "Full export history & audit trail.",
        },
      },
      protection: {
        title: "How we protect your data",
        description:
          "Every campaign publish the organization, reward, data types requested, and processing timeline. You can revoke consent instantly and we push payout updates to the payments queue once batches reconcile.",
        badges: {
          consentLogged: "Consent logged",
          payoutTracked: "Payout tracked",
          exportAudited: "Export audited",
        },
        assistant: {
          button: "Ask Polaris assistant to review consent text",
          toastTitle: "Need help?",
          toastDescription:
            "The assistant can draft questions for the research coordinator.",
        },
      },
      cohortMatches: {
        title: "Nhóm nghiên cứu phù hợp",
        description:
          "Mỗi đêm, hệ thống sẽ tự động so sánh tiêu chí nhóm nghiên cứu với hồ sơ sức khỏe mới nhất của bạn. Hãy xem lại các kết quả bên dưới trước khi đồng ý tham gia.",
        empty:
          "Chưa có nhóm nghiên cứu nào phù hợp. Hãy tải thêm hồ sơ hoặc quay lại sau khi hệ thống được cập nhật.",
        table: {
          campaign: "Chiến dịch",
          reason: "Lý do phù hợp",
          matchedAt: "Thời điểm khớp",
        },
        unknownCampaign: "Chiến dịch không xác định",
        reasonFallback: "Đáp ứng tiêu chí nhóm nghiên cứu",
      },
      campaigns: {
        title: "Campaigns",
        description:
          "Browse eligible programs, then toggle consent whenever you need.",
        organizationFallback: "Independent study",
        badge: { consented: "Consented", review: "Review" },
        rewardLabel: "Reward {amount}",
      },
      consent: {
        title: "Consent cockpit",
        description:
          "Grant, review, or revoke access for the selected campaign. Changes take effect immediately.",
        status: {
          pending: "Pending review",
          active: "Active consent",
          revoked: "Revoked",
        },
        rewardLedger: {
          title: "Sổ theo dõi chi trả",
          empty:
            "Chưa có khoản chi trả nào được ghi nhận. Khi các lô thanh toán được xử lý xong, các bản ghi sẽ xuất hiện tại đây.",
          table: {
            amount: "Số tiền",
            type: "Loại",
            status: "Trạng thái",
            notes: "Ghi chú",
          },
        },
        exports: {
          title: "Lịch sử xuất dữ liệu",
          empty:
            "Chưa có lần xuất dữ liệu nào. Khi dữ liệu được chia sẻ, bạn sẽ thấy các bản ghi kèm tham chiếu thanh toán ở đây.",
          table: {
            exported: "Thời điểm xuất",
            dataTypes: "Loại dữ liệu",
            records: "Số bản ghi",
            paymentStatus: "Trạng thái thanh toán",
          },
        },
        batches: {
          title: "Payment batches",
          caption: "Recent payment batches submitted for marketplace payouts",
          table: {
            batch: "Batch",
            processor: "Processor",
            items: "Items",
            submitted: "Submitted",
            status: "Status",
          },
        },
      },
      tips: {
        title: "Marketplace tips",
        description: "Stay in control with these quick reminders.",
        entries: {
          reviewConsent: {
            title: "Review consent PDFs",
            description:
              "Each campaign links to its legally binding consent text. Polaris stores every version for audit readiness.",
          },
          trackPayouts: {
            title: "Track payouts",
            description:
              "Pending payouts move to submitted once the payments worker enqueues the batch. We notify you in the assistant panel.",
          },
          controlExports: {
            title: "Control exports",
            description:
              "You can download your own export history or revoke sharing at any time. Polaris updates all partners automatically.",
          },
        },
      },
    },
    biomarkers: {
      breadcrumb: "Chỉ số sinh học",
      pageTitle: "Theo dõi chỉ số sinh học",
      pageDescription:
        "Theo dõi kết quả xét nghiệm theo thời gian, so sánh với ngưỡng tham chiếu và nhận cảnh báo do AI gợi ý khi có thay đổi quan trọng.",
      header: {
        showingTemplate:
          "Đang hiển thị {biomarkers} chỉ số · {readings} lần ghi · {flagged} lần ngoài ngưỡng",
        toggleAll: "Hiển thị tất cả",
        toggleFlaggedOnly: "Chỉ hiển thị giá trị ngoài ngưỡng",
      },
      empty:
        "Không có kết quả nào cho bộ lọc này. Hãy thêm kết quả xét nghiệm đầu tiên để bắt đầu theo dõi xu hướng.",
      table: {
        biomarker: "Chỉ số",
        trend: "Xu hướng",
        latestValue: "Giá trị mới nhất",
        referenceRange: "Khoảng tham chiếu",
        date: "Ngày",
        status: "Trạng thái",
      },
      card: {
        readingsCount: "{count} lần ghi",
        trendAria: "Xu hướng của chỉ số {biomarker}",
        latestValue: "Giá trị mới nhất",
        referenceRange: "Khoảng tham chiếu",
        date: "Ngày",
        status: "Trạng thái",
      },
      status: {
        noRange: "Chưa đặt khoảng tham chiếu",
        noRangeHelper: "Chưa có khoảng tham chiếu cho chỉ số này",
        above: "Trên khoảng tham chiếu",
        aboveHelper: "Mục tiêu ≤ {max}",
        below: "Dưới khoảng tham chiếu",
        belowHelper: "Mục tiêu ≥ {min}",
        within: "Trong khoảng tham chiếu",
        withinHelper: "Đang trong ngưỡng mong muốn",
        qualitative: "Định tính",
        qualitativeHelper: "Kết quả không phải số",
      },
      dialog: {
        trigger: "Thêm kết quả",
        title: "Thêm kết quả chỉ số sinh học",
        description:
          "Ghi lại kết quả xét nghiệm mới để giữ cho xu hướng luôn được cập nhật và biết ngay chỉ số đó so với khoảng tham chiếu.",
        form: {
          biomarkerLabel: "Chỉ số",
          biomarkerPlaceholder: "ví dụ: CA‑125",
          valueLabel: "Giá trị",
          unitLabel: "Đơn vị",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Khoảng tham chiếu (nhỏ nhất)",
          refMaxLabel: "Khoảng tham chiếu (lớn nhất)",
          optionalPlaceholder: "Không bắt buộc",
          observedLabel: "Ghi nhận lúc",
          saveButton: "Lưu kết quả",
          saving: "Đang lưu...",
          cancel: "Hủy",
        },
      },
      toasts: {
        saved: "Đã lưu chỉ số sinh học.",
        saveError: "Không thể lưu chỉ số sinh học này. Vui lòng thử lại.",
        invalid: "Kiểm tra các trường được đánh dấu rồi thử lại.",
      },
      categories: {
        trendable: {
          title: "Dấu ấn khối u & xét nghiệm labo",
          description:
            "Giá trị định lượng có thể theo dõi theo thời gian so với khoảng tham chiếu.",
        },
        molecular: {
          title: "Phát hiện phân tử & gen",
          description:
            "Các phát hiện định tính như đột biến, tái sắp xếp hoặc marker IHC.",
        },
        other: {
          title: "Biomarker khác",
          description: "Các kết quả không thuộc những nhóm trên.",
        },
      },
      historyDialog: {
        titleTemplate: "Lịch sử {biomarker}",
        descriptionTemplate: "Đang hiển thị {count} lần đo theo thời gian",
        empty: "Chưa có dữ liệu",
        close: "Đóng",
      },
    },

    settings: {
      menu: {
        account: "Tài khoản",
        appearance: "Giao diện",
        language: "Ngôn ngữ",
        connections: "Kết nối",
        notifications: "Thông báo",
        sessions: "Phiên đăng nhập",
        password: "Mật khẩu",
      },
      pages: {
        account: {
          title: "Tài khoản",
          avatar: "Ảnh đại diện",
          clickToChange: "Nhấp vào ảnh đại diện để thay đổi ảnh hồ sơ của bạn.",
          nameEmail: "Họ tên & địa chỉ email",
          currentSignIn: "Phiên đăng nhập hiện tại",
          signedInAs: "Bạn đang đăng nhập với email {email}",
          deleteAccount: "Xóa tài khoản",
          deleteDescription:
            "Tài khoản của bạn sẽ bị xóa vĩnh viễn và không thể khôi phục.",
        },
        appearance: {
          title: "Giao diện",
          description:
            "Tùy chỉnh cách ứng dụng hiển thị. Có thể tự động chuyển giữa chế độ sáng và tối.",
        },
        language: {
          title: "Ngôn ngữ",
          description:
            "Đặt ngôn ngữ ưa thích của bạn cho nội dung do AI tạo và tóm tắt.",
          hint: "Cài đặt này xác định ngôn ngữ cho nội dung do AI tạo và tóm tắt.",
          save: "Lưu tùy chọn",
          saving: "Đang lưu...",
        },
        connections: {
          title: "Kết nối",
          description:
            "Kết nối tài khoản của bạn với các dịch vụ bên thứ ba bên dưới.",
        },
        notifications: {
          title: "Thông báo",
          description:
            "Cài đặt cách Polaris nhắc bạn về các cập nhật liên quan đến chăm sóc.",
          form: {
            cardTitle: "Tùy chọn nhắc nhở",
            cardDescription:
              "Thiết lập tần suất, kênh gửi và thời gian gửi nhắc nhở.",
            enableLabel: "Bật nhắc nhở",
            enableDescription:
              "Nhắc nhở bao gồm tóm tắt tài liệu hằng ngày, tổng hợp từ AI và các thử nghiệm lâm sàng phù hợp.",
            cadenceLabel: "Tần suất",
            sendTimeLabel: "Thời gian nhắc (UTC)",
            timezoneLabel: "Múi giờ",
            timezoneFootnote:
              "Lựa chọn múi giờ sẽ được lưu cho các lần gửi trong tương lai.",
            channelsLabel: "Kênh gửi",
            cadenceOptions: {
              daily: "Hằng ngày",
              weekly: "Hằng tuần",
              monthly: "Hằng tháng",
            },
            channelNames: { email: "Email", sms: "SMS", push: "Thông báo đẩy" },
            save: "Lưu tùy chọn",
            saving: "Đang lưu...",
          },
          upcoming: {
            title: "Lịch gửi sắp tới",
            description:
              "Theo dõi lần gửi tiếp theo và các nhắc nhở đã gửi gần đây.",
            nextReminder: "Lần nhắc tiếp theo",
            disabled: "Hiện đang tắt nhắc nhở.",
            recentTitle: "Nhắc nhở gần đây",
            recentEmpty: "Chưa có nhắc nhở nào được gửi.",
          },
        },
        email: {
          title: "Thông báo qua email",
          description:
            "Quản lý cài đặt thông báo qua email và đăng ký nhận tin của bạn.",
          cardTitle: "Cài đặt email",
          cardDescription:
            "Thiết lập cách và thời điểm bạn muốn nhận thông báo qua email.",
          save: "Lưu cài đặt",
          saving: "Đang lưu...",
          enableLabel: "Bật thông báo qua email",
          enableDescription: "Nhận thông báo từ Polaris qua email.",
          frequencyLabel: "Tần suất thông báo",
          frequencyHelp: "Chọn tần suất bạn muốn nhận thông báo.",
          digestTimeLabel: "Thời gian gửi bản tóm tắt",
          digestTimeHelp: "Bạn muốn nhận bản tóm tắt hằng ngày lúc mấy giờ?",
          categoriesLabel: "Nhóm thông báo",
          categoriesDescription: "Chọn những loại thông báo mà bạn muốn nhận.",
          frequencyOptions: {
            instant: "Ngay lập tức",
            daily: "Hằng ngày",
            weekly: "Hằng tuần",
            never: "Không nhận",
          },
          categories: {
            appointments: {
              name: "Lịch hẹn",
              description: "Thông báo khi sắp đến các lịch hẹn quan trọng.",
            },
            documents: {
              name: "Tài liệu",
              description: "Thông báo khi có tài liệu y khoa mới được tải lên.",
            },
            messages: {
              name: "Tin nhắn",
              description: "Cảnh báo khi có tin nhắn mới từ đội ngũ chăm sóc.",
            },
            biomarkers: {
              name: "Chỉ số xét nghiệm",
              description:
                "Thông báo kết quả chỉ số xét nghiệm và các cảnh báo liên quan.",
            },
            tasks: {
              name: "Công việc & nhắc việc",
              description: "Nhắc nhở công việc cần làm và các hạn chót.",
            },
            system: {
              name: "Thông báo hệ thống",
              description:
                "Cập nhật hệ thống quan trọng và thông tin liên quan đến tài khoản.",
            },
            marketing: {
              name: "Tin tức & cập nhật",
              description: "Cập nhật sản phẩm, mẹo sử dụng và bản tin.",
            },
          },
        },
        password: {
          title: "Mật khẩu",
          changeTitle: "Thay đổi mật khẩu",
          changeDescription:
            "Nếu bạn đã đặt mật khẩu, bạn có thể cập nhật tại đây. Nếu quên mật khẩu, hãy đặt lại bằng liên kết bên dưới.",
          resetTitle: "Đặt lại mật khẩu",
          resetDescription:
            "Nếu bạn quên mật khẩu, bạn có thể đặt lại tại đây. Nếu đăng ký bằng Github / Google hoặc các dịch vụ khác, bạn cũng có thể thiết lập mật khẩu mới từ trang này.",
          resetCta: "Đặt lại mật khẩu ↗",
        },
        sessions: {
          title: "Phiên đăng nhập",
          description:
            "Khi cần, bạn có thể đăng xuất khỏi tất cả các phiên đăng nhập trên trình duyệt khác. Một số phiên gần đây được liệt kê bên dưới (danh sách có thể chưa đầy đủ). Nếu bạn nghi ngờ tài khoản bị xâm nhập, hãy đổi mật khẩu ngay.",
        },
      },
    },
  },
};

// biome-ignore-all lint/style/noNonNullAssertion: locale augmentation mutates guaranteed base branches
import type { TranslationDictionaryOverride } from "../types";
import {
  adminDashboardUiFallback,
  clinicalTrialResultsExperienceFallback,
  patientOverviewMobileSummaryFallback,
} from "./dashboard-ui-fallback";

export const vi: TranslationDictionaryOverride = {
  languageName: "Tiếng Việt",
  common: {
    home: "Trang chủ",
    labels: {
      patient: "Bệnh nhân",
      you: "Bạn",
      features: "Tính năng",
      security: "Bảo mật",
    },
    reports: {
      tagline: "Bảo mật • Tạo bởi AI • Không phải lời khuyên y khoa",
      anonymousPatient: "Ẩn danh",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "Bệnh nhân",
        generated: "Tạo",
        reference: "Tham chiếu",
        guideline: "Hướng dẫn",
        language: "Ngôn ngữ",
        model: "Mô hình",
        citations: "Trích dẫn",
        trials: "Thử nghiệm lâm sàng",
        status: "Trạng thái",
        agent: "Tác nhân",
        assessment: "Đánh giá",
        complianceScore: "Điểm tuân thủ",
        overallConfidence: "Độ tin cậy tổng thể",
      },
      markdown: {
        disclaimer:
          "**TUYÊN BỐ MIỄN TRỪ TRÁCH NHIỆM:** Báo cáo này được tạo bởi Polaris AI. Chỉ nhằm mục đích cung cấp thông tin và không cấu thành lời khuyên y khoa, chẩn đoán hoặc điều trị. Luôn tham khảo ý kiến chuyên gia y tế có chuyên môn.",
      },
      medicalDisclaimer: {
        label: "TUYÊN BỐ MIỄN TRỪ TRÁCH NHIỆM Y KHOA:",
        text: "Báo cáo này được tạo bởi hệ thống trí tuệ nhân tạo (Polaris) và chỉ nhằm mục đích cung cấp thông tin và giáo dục. Báo cáo không cấu thành lời khuyên y khoa, chẩn đoán hoặc điều trị. Nội dung ở đây không nên được sử dụng thay thế cho lời khuyên, chẩn đoán hoặc điều trị y khoa chuyên nghiệp. Luôn hỏi ý kiến bác sĩ của bạn hoặc chuyên gia chăm sóc sức khỏe có chuyên môn khi có bất kỳ câu hỏi nào về một tình trạng y tế. Không bao giờ bỏ qua lời khuyên y khoa chuyên nghiệp hoặc trì hoãn việc tìm kiếm chăm sóc y tế chỉ vì những gì bạn đọc trong báo cáo này.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Bệnh nhân hoặc Người thân",
      caregiver_support: "Nhóm người chăm sóc",
      caregiver_family_doctor: "Bác sĩ gia đình",
      caregiver_oncologist: "Bác sĩ ung bướu",
      admin: "Quản trị viên",
    },
    recommendations: {
      avoid: "Tránh",
      use_with_caution: "Thận trọng khi dùng",
      acceptable: "Có thể chấp nhận",
    },
    actions: {
      contactSupport: "Liên hệ hỗ trợ",
      signIn: "Đăng nhập",
      signUp: "Đăng ký",
      getStarted: "Bắt đầu miễn phí",
      startFreeToday: "Bắt đầu miễn phí ngay",
      seeHowItWorks: "Xem cách hoạt động",
      signOut: "Đăng xuất",
      save: "Lưu",
      cancel: "Hủy",
      delete: "Xóa",
      deleteConfirmation: "Bạn có chắc chắn muốn xóa không?",
      edit: "Chỉnh sửa",
      view: "Xem",
      download: "Tải xuống",
      upload: "Tải lên",
      search: "Tìm kiếm",
      filter: "Lọc",
      addFilter: "Thêm bộ lọc",
      export: "Xuất",
      remove: "Gỡ",
      clear: "Xóa sạch",
      more: "Thêm",
      close: "Đóng",
      confirm: "Xác nhận",
      submit: "Gửi",
      continue: "Tiếp tục",
      back: "Quay lại",
      backToHome: "Quay lại trang chủ",
      goHome: "Về trang chủ",
      reloadPage: "Tải lại trang",
      scrollToTop: "Cuộn lên đầu",
      scrollToBottom: "Cuộn xuống cuối",
    },
    reportPdfActions: {
      downloadPdf: "Tải xuống PDF",
      emailReport: "Gửi báo cáo qua email",
      printFallback: "In",
      generatingPdf: "Đang tạo PDF...",
      pdfUnavailable: "PDF không khả dụng",
      menuAriaLabel: "Thao tác báo cáo",
      emailDialog: {
        title: "Gửi bản sao PDF qua email",
        description:
          "Gửi một bản sao bảo mật của báo cáo PDF này đến địa chỉ email.",
        emailLabel: "Email người nhận",
        emailPlaceholder: "bacsi@vi-du.com",
        cancel: "Hủy",
        send: "Gửi email",
        sending: "Đang gửi...",
        success: "Email báo cáo đã được đưa vào hàng đợi thành công.",
        errors: {
          invalidEmail: "Vui lòng nhập địa chỉ email hợp lệ.",
          rateLimited:
            "Quá nhiều yêu cầu gửi email cho báo cáo này. Vui lòng thử lại sau.",
          reportNotFound: "Không tìm thấy báo cáo.",
          pdfGenerating:
            "PDF vẫn đang được tạo. Vui lòng đợi và thử lại sau giây lát.",
          pdfUnavailable: "Bản PDF không khả dụng cho báo cáo này.",
          queueUnavailable:
            "Dịch vụ gửi email tạm thời không khả dụng. Vui lòng thử lại sau.",
          generic: "Không thể gửi email báo cáo vào lúc này.",
        },
      },
    },
    a11y: {
      breadcrumb: "Đường dẫn điều hướng",
      analysisProgress: "Tiến độ phân tích",
      secondOpinionAnalysisProgress: "Tiến độ phân tích ý kiến thứ hai",
    },
    languageSwitcher: {
      label: "Ngôn ngữ",
      placeholder: "Chọn ngôn ngữ",
    },
    passwordField: {
      show: "Hiện mật khẩu",
      hide: "Ẩn mật khẩu",
    },
    colorSchemeToggle: {
      toggleLabel: "Chuyển đổi chủ đề màu",
      lightTheme: "Sáng",
      darkTheme: "Tối",
      systemTheme: "Hệ thống",
    },
    appLogo: {
      tagline: "Bệnh nhân là trung tâm",
    },
    avatarCropper: {
      changeImage: "Thay đổi hình ảnh",
      uploadImage: "Tải hình ảnh lên",
      userAvatar: "Ảnh đại diện người dùng",
      defaultAvatar: "Ảnh đại diện mặc định",
      removeImage: "Xóa hình ảnh",
      uploadImageFile: "Tải tệp hình ảnh lên",
      avatarCropperTitle: "Cắt ảnh đại diện",
      avatarCropperDescription: "Hộp thoại cắt ảnh đại diện",
      zoomSlider: "Thanh trượt thu phóng",
      cancel: "Hủy",
      setAvatar: "Đặt ảnh đại diện",
    },
    avatarSelector: {
      currentAvatarAlt: "Ảnh đại diện hiện tại",
      fileSizeError: "Kích thước tệp phải nhỏ hơn {maxSize}.",
      fileTypeError: "Chỉ hỗ trợ các định dạng .jpg, .jpeg, .png và .webp.",
      changeAvatar: "Thay đổi ảnh đại diện",
      deleteAvatar: "Xóa ảnh đại diện",
      addAvatar: "Thêm ảnh đại diện",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate:
          'Tệp "{file}" không phải là loại tệp được chấp nhận.',
        maxFilesTemplate: "Bạn chỉ có thể tải lên tối đa {maxFiles} tệp.",
        someFilesTooLargeTemplate:
          "Một số tệp vượt quá kích thước tối đa {maxSize}.",
        fileTooLargeTemplateSingle: "Tệp vượt quá kích thước tối đa {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Mẹo Polaris",
    },
    status: {
      loading: "Đang tải…",
      loadingIndicator: "Đang tải…",
      saving: "Đang lưu…",
      deleting: "Đang xóa…",
      signingOut: "Đang đăng xuất…",
      processing: "Đang xử lý…",
      reprocessing: "Đang xử lý lại…",
      updating: "Đang cập nhật…",
      creating: "Đang khởi tạo…",
      success: "Thành công",
      error: "Lỗi",
      warning: "Cảnh báo",
      info: "Thông tin",
      pending: "Đang chờ",
      ready: "Sẵn sàng",
      failed: "Thất bại",
      archived: "Đã lưu trữ",
      open: "Mở",
      snoozed: "Đã tạm dừng",
      cleared: "Đã xóa",
    },
    priorities: {
      low: "Thấp",
      normal: "Bình thường",
      standard: "Tiêu chuẩn",
      medium: "Trung bình",
      high: "Cao",
      urgent: "Khẩn cấp",
      critical: "Nghiêm trọng",
    },
    messages: {
      pleaseTryAgain: "Vui lòng thử lại",
      noResultsFound: "Không tìm thấy kết quả",
      invalidRequest: "Yêu cầu không hợp lệ",
      failedToLoadImage: "Tải hình ảnh thất bại",
      unknown: "Không xác định",
      unauthorized: "Không được phép",
      forbidden: "Không có quyền",
      profileIncomplete: "Hồ sơ chưa hoàn chỉnh",
      tooManyRequests: "Quá nhiều yêu cầu",
      internalServerError: "Lỗi máy chủ nội bộ",
      methodNotAllowed: "Phương thức không được phép",
      invalidJsonPayload: "Dữ liệu JSON không hợp lệ",
      invalidJsonBody: "Nội dung JSON không hợp lệ",
      templateRequired: "Mẫu là bắt buộc",
      patientIdRequired: "Cần có ID bệnh nhân.",
      validationFailed: "Xác thực thất bại",
      invalidIntent: "Ý định không hợp lệ",
      invalidAction: "Hành động không hợp lệ.",
      invalidColorScheme: "Chủ đề màu không hợp lệ",
      invalidTextSize: "Tùy chọn cỡ chữ không hợp lệ",
    },
    pageFeedback: {
      ariaLabel: "Phản hồi trang",
      title: "Có hữu ích không?",
      description:
        "Phản hồi của bạn giúp chúng tôi cải thiện Polaris. Vui lòng tránh chia sẻ chi tiết y tế cá nhân.",
      thanks: "Cảm ơn — điều này giúp chúng tôi cải thiện.",
      reasonPrompt: "Vấn đề là gì?",
      actions: {
        yes: "Có",
        no: "Không",
        skip: "Bỏ qua",
      },
      reasons: {
        notSureNext: "Không chắc nên làm gì tiếp theo",
        tooConfusing: "Khó hiểu",
        tooTechnical: "Quá kỹ thuật",
        missingInfo: "Thiếu thông tin",
        bug: "Có gì đó không hoạt động",
        other: "Khác",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Đã xem không gian làm việc của bệnh nhân",
        viewedSummary: "Đã xem tóm tắt bệnh nhân",
        viewedDocumentsTab: "Đã xem tab tài liệu",
        viewedMessagesTab: "Đã xem tab tin nhắn",
        viewedTasksTab: "Đã xem tab công việc",
        viewedAccessTab: "Đã xem tab quyền truy cập",
        viewedDocument: "Đã xem tài liệu",
        viewedDocumentWithTitle: "Đã xem tài liệu: {title}",
        uploadedDocument: "Đã tải lên tài liệu",
        uploadedDocumentWithTitle: "Đã tải lên tài liệu: {title}",
        approvedExtraction: "Đã phê duyệt trích xuất AI",
        approvedExtractionWithTitle: "Đã phê duyệt trích xuất AI cho: {title}",
        sentMessage: "Đã gửi tin nhắn",
        markedMessagesRead: "Đã đánh dấu tin nhắn là đã đọc",
        markedMessagesReadWithCount: "Đã đánh dấu {count} tin nhắn là đã đọc",
        createdTask: "Đã tạo công việc",
        createdTaskWithTitle: "Đã tạo công việc: {title}",
        updatedTask: "Đã cập nhật công việc",
        updatedTaskWithTitle: "Đã cập nhật công việc: {title}",
        updatedTaskFieldWithTitle: "Đã cập nhật {field} cho công việc: {title}",
        movedTask: "Đã di chuyển công việc",
        movedTaskWithDetails:
          'Đã di chuyển công việc "{title}" từ {from} đến {to}',
        changedAccessWithLevels:
          "Đã thay đổi quyền truy cập từ {prev} sang {newLevel}",
        updatedPermissions: "Đã cập nhật quyền",
        requestedManageAccess: "Đã yêu cầu quyền quản lý",
        approvedManageAccessRequest: "Đã phê duyệt yêu cầu quyền quản lý",
        deniedManageAccessRequest: "Đã từ chối yêu cầu quyền quản lý",
        adjustedCredits: "Đã điều chỉnh tín dụng",
        adjustedCreditsWithAmount: "Đã điều chỉnh tín dụng {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Dấu thời gian",
        actorName: "Tên người thực hiện",
        actorEmail: "Email người thực hiện",
        actorRole: "Vai trò người thực hiện",
        patientName: "Tên bệnh nhân",
        patientEmail: "Email bệnh nhân",
        action: "Hành động",
        resourceType: "Loại tài nguyên",
        resourceId: "ID tài nguyên",
        description: "Mô tả",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Ảnh chụp bối cảnh bệnh nhân",
        documentSummaries: "## Tóm tắt tài liệu",
        selfReports: "## Tự báo cáo",
        biomarkers: "## Biomarker",
        timeline: "## Dòng thời gian",
        careTasks: "## Công việc chăm sóc",
        patientQuestions: "## Câu hỏi của bệnh nhân",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Ngày",
            category: "Danh mục",
            symptom: "Triệu chứng",
            severity: "Mức độ",
            notes: "Ghi chú",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Tên chỉ số",
            value: "Giá trị",
            flagged: "Đánh dấu",
            observed: "Ngày quan sát",
          },
        },
        timeline: {
          headers: {
            date: "Ngày",
            type: "Loại",
            title: "Tiêu đề",
            description: "Mô tả",
          },
        },
        careTasks: {
          headers: {
            status: "Trạng thái",
            category: "Danh mục",
            priority: "Ưu tiên",
            title: "Tiêu đề",
            due: "Hạn",
          },
        },
      },
      defaults: {
        notReported: "Chưa báo cáo",
        unknown: "không rõ",
        unknownDate: "một ngày không rõ",
        symptomCategory: "triệu chứng",
        unknownBiomarker: "Biomarker không rõ",
        yes: "có",
        no: "không",
        eventType: "sự kiện",
        untitledEvent: "Sự kiện không có tiêu đề",
        done: "đã xong",
        open: "chưa xong",
        other: "khác",
        normalPriority: "bình thường",
        untitledTask: "Công việc không có tiêu đề",
        dash: "—",
        recent: "gần đây",
        sourceChat: "trò chuyện trợ lý",
        sourceDeepSearch: "tìm kiếm chuyên sâu",
        lowConfidenceUploadDateTemplate:
          "Không rõ ngày (được lưu theo ngày tải lên {date} để xem xét)",
      },
      documentSummaryUnavailableTemplate: "Chưa có tóm tắt cho tài liệu {id}",
      updatedTemplate: " _(cập nhật {date})_",
    },
    tables: {
      defaults: {
        notReported: "Chưa báo cáo",
        untitledSource: "Nguồn không có tiêu đề",
      },
      biomarkers: {
        headers: {
          observed: "Ngày quan sát",
        },
      },
    },
    shortcuts: {
      heading: "Phím tắt bàn phím",
      descriptions: {
        goToDashboard: "Đi tới Trang chủ",
        goToDocuments: "Đi tới Tài liệu",
        goToMessages: "Đi tới Tin nhắn",
        goToSettings: "Đi tới Cài đặt",
        search: "Tìm kiếm",
        newDocument: "Tài liệu mới",
        toggleTheme: "Chuyển đổi giao diện",
        showHelp: "Hiển thị trợ giúp",
        formSubmit: "Gửi biểu mẫu",
        formCancel: "Hủy",
        formReset: "Đặt lại biểu mẫu",
        table: {
          next: "Hàng tiếp theo",
          previous: "Hàng trước đó",
          first: "Hàng đầu tiên",
          last: "Hàng cuối cùng",
          select: "Chọn hàng",
          open: "Mở hàng",
        },
      },
    },
    pagination: {
      ariaLabel: "Phân trang",
      pageOfTemplate: "Trang {page} trên {total}",
      previous: "Trước",
      next: "Sau",
      goToPrevious: "Tới trang trước",
      goToNext: "Tới trang sau",
      morePages: "Nhiều trang hơn",
    },
    form: {
      name: "Tên",
      email: "Email",
      password: "Mật khẩu",
      confirmPassword: "Xác nhận mật khẩu",
      description: "Mô tả",
    },
    commandPalette: {
      title: "Bảng lệnh",
      description: "Tìm lệnh để chạy…",
    },
    reportViewMode: {
      legend: "Chế độ xem báo cáo",
      modes: {
        simple: {
          label: "Nói đơn giản",
          description: "Tóm tắt và bước tiếp theo",
        },
        clinical: {
          label: "Chi tiết lâm sàng",
          description: "Báo cáo đầy đủ và chi tiết kỹ thuật",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "Chế độ đơn giản",
      clinicalView: "Chi tiết lâm sàng",
      overview: "Tổng quan",
      bottomLine: "Kết luận chính",
      keyFindings: "Phát hiện chính",
      priority: "Mức ưu tiên",
      certainty: "Độ chắc chắn",
      urgentDiscussion: "Nội dung cần trao đổi khẩn",
      dataCompleteness: "Mức độ đầy đủ của dữ liệu",
      limitations: "Hạn chế",
      evidence: "Bằng chứng và nguồn",
      gaps: "Khoảng trống dữ liệu",
      discussionItems: "Câu hỏi và hành động",
      provenance: "Nguồn gốc",
      generated: "Được tạo",
      engine: "Công cụ phân tích",
      promptVersion: "Phiên bản chỉ dẫn",
      schemaVersion: "Phiên bản lược đồ",
      inputSnapshot: "Ảnh chụp dữ liệu đầu vào",
      current: "Báo cáo hiện tại",
      outdated: "Báo cáo lỗi thời",
      unsupported: "Phiên bản báo cáo không được hỗ trợ",
      newerData: "Có dữ liệu bệnh nhân mới hơn",
      upgradeTitle: "Báo cáo này dùng định dạng phân tích cũ",
      upgradeDescription:
        "Nội dung cũ không được hiển thị, sao chép, gửi email hoặc xuất tại đây. Hãy chạy bản nâng cấp miễn phí một lần, có thể kiểm tra, để tạo báo cáo hiện tại từ ảnh chụp được ủy quyền mới nhất.",
      upgradeAction: "Chạy nâng cấp miễn phí",
      upgradeError:
        "Bản nâng cấp chưa sẵn sàng. Hãy thử lại sau ít phút hoặc liên hệ hỗ trợ.",
      unsupportedTitle: "Báo cáo này được tạo bằng định dạng mới hơn",
      unsupportedDescription:
        "Trình xem hiện tại không thể hiển thị phiên bản này một cách an toàn.",
      sectionSelector: "Phần báo cáo",
      openSource: "Mở chi tiết nguồn",
      insufficientEvidence: "Không đủ bằng chứng đã xác minh",
    },
    aiDataQuality: {
      title: "Về kết quả này",
      description: "Kiểm tra nhanh những gì đã được dùng để tạo báo cáo này.",
      fields: {
        updated: "Cập nhật",
        records: "Hồ sơ đã dùng",
        sources: "Nguồn nghiên cứu",
        missing: "Thông tin còn thiếu",
        confidence: "Độ tin cậy",
      },
      values: {
        unknown: "Không rõ",
        recordsTemplate: "{count} hồ sơ",
        sourcesTemplate: "{count} nguồn",
        missingNone: "Không có mục nào",
        missingTemplate: "{count} mục",
      },
      warnings: {
        newerDataTitle: "Có thông tin mới",
        newerDataDescription:
          "Bạn có hồ sơ mới hơn kể từ khi báo cáo này được tạo. Hãy cân nhắc chạy lại.",
      },
      actions: {
        addRecords: "Thêm hồ sơ",
      },
      caveat:
        "Không phải lời khuyên y tế. AI có thể sai. Hãy dùng như điểm khởi đầu và xác nhận với đội ngũ chăm sóc của bạn.",
    },
    sidebar: {
      title: "Thanh bên",
      mobileDescription: "Hiển thị thanh bên trên di động.",
      toggleLabel: "Chuyển đổi thanh bên",
    },
    workspace: {
      viewModeLegend: "Chế độ xem không gian làm việc",
    },
    brand: {
      polarisIconAlt: "Biểu tượng Polaris",
      polarisWordmarkAlt: "Logo chữ Polaris",
      google: "Google",
      github: "GitHub",
    },
    search: {
      quickPlaceholder: "Tìm kiếm nhanh…",
      recent: "Gần đây",
    },
    assistant: {
      breadcrumb: "Trợ lý",
      heroTitle: "Không gian làm việc Trợ lý AI",
      heroDescription:
        "Tiếp tục cuộc trò chuyện, nhấn vào gợi ý nhanh và nhận phản hồi AI thời gian thực với nhận thức ngữ cảnh thông minh.",
      sidebar: {
        title: "Hội thoại",
        description: "Quay lại chủ đề trước hoặc bắt đầu mới.",
        newChatAria: "Bắt đầu trò chuyện mới",
        empty:
          "Chưa có cuộc hội thoại nào. Hãy bắt đầu trò chuyện để khởi đầu hành trình cùng người bạn đồng hành AI.",
      },
      header: {
        newConversation: "Cuộc hội thoại mới",
        updatedAgo: "Cập nhật {distance}",
        readyFirstMessage: "Sẵn sàng hỗ trợ bạn",
        messagesCount: "{count} tin nhắn",
      },
      conversation: {
        emptyState: {
          title: "Chưa có tin nhắn",
          description: "Bắt đầu cuộc trò chuyện để xem tin nhắn ở đây",
        },
      },
      input: {
        placeholder:
          "Hãy hỏi tôi về tóm tắt hồ sơ, gợi ý bước tiếp theo, hoặc bất kỳ thắc mắc nào…",
        placeholderGeneric: "Bạn muốn biết gì?",
      },
      toasts: {
        sendFailed: "Không thể gửi tin nhắn. Vui lòng thử lại.",
        selectConversation:
          "Vui lòng chọn một cuộc hội thoại trước khi bắt đầu.",
        waitStreaming: "Vui lòng đợi phản hồi hiện tại hoàn tất.",
      },
      stats: {
        online: "Trực tuyến & Sẵn sàng",
        idle: "Đang chờ",
        prompts: "Câu hỏi",
        responses: "Phản hồi",
        thisWeek: "tuần này",
        flagged: "Đã đánh dấu",
        biomarkers: "chỉ số",
        latestDoc: "Tài liệu mới:",
        untitled: "Chưa có tiêu đề",
        nextEvent: "Sự kiện tiếp theo:",
        onDate: "vào ngày",
      },
      empty: {
        title: "Bắt đầu cuộc trò chuyện",
        description:
          "Bạn có thể hỏi về tài liệu y tế, chuẩn bị cho buổi khám sắp tới, hoặc yêu cầu tóm tắt thông tin cho người thân. Trợ lý AI luôn sẵn sàng hỗ trợ bạn từng bước một.",
        features: {
          documentAnalysis: "Phân tích tài liệu chuyên sâu",
          visitPreparation: "Chuẩn bị kỹ lưỡng cho buổi khám",
          healthSummaries: "Tóm tắt tình trạng sức khỏe",
          biomarkerInsights: "Phân tích xu hướng chỉ số sinh học",
        },
      },
      summaryCard: {
        title: "Tóm tắt từ trợ lý",
        online: "Trực tuyến",
        idle: "Nhàn rỗi",
        updated: "Cập nhật {relative}",
        updatedFallback: "Vừa cập nhật",
      },
      ui: {
        quickPrompts: "Gợi ý nhanh",
        thinking: "Đang suy nghĩ…",
        thoughtShort: "Suy nghĩ trong vài giây",
        thoughtDuration: "Suy nghĩ trong {seconds} giây",
        usedSourcesTemplate: "Đã sử dụng {count} nguồn",
        send: "Gửi tin nhắn",
        previousBranch: "Nhánh trước",
        nextBranch: "Nhánh sau",
        branchPageTemplate: "{current} trên {total}",
      },
      attachments: {
        addPhotosOrFiles: "Thêm ảnh hoặc tệp",
        uploadFiles: "Tải tệp lên",
        imageLabel: "Hình ảnh",
        fileLabel: "Đính kèm",
        altFallback: "đính kèm",
        removeAttachmentAria: "Xóa đính kèm",
        errors: {
          accept: "Không có tệp nào khớp loại được chấp nhận.",
          maxFileSize: "Tất cả tệp vượt quá kích thước tối đa.",
          maxFiles: "Quá nhiều tệp. Một số không được thêm.",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "Tải lên hồ sơ sức khỏe",
    title: "Tải lên hồ sơ sức khỏe",
    subtitle:
      "{caregiverName} đã mời bạn tải hồ sơ lên không gian chăm sóc Polaris của bạn. Liên kết bảo mật này hết hạn trong vòng 24 giờ và chỉ cho phép một lần gửi.",
    acceptedNotice: "Thỏa thuận tải lên chỉ áp dụng cho lần gửi này.",
    paymentRequired:
      "Người chăm sóc cần thêm tín dụng trước khi các hồ sơ này có thể được xử lý. Vui lòng liên hệ với họ rồi thử lại sau.",
    unavailable: {
      title: "Liên kết tải lên này không khả dụng",
      message:
        "Liên kết có thể đã hết hạn, đã được sử dụng, bị thu hồi hoặc được nhập không đúng. Vui lòng yêu cầu người chăm sóc cung cấp liên kết tải lên mới.",
    },
    agreement: {
      title: "Thỏa thuận tải lên",
      description:
        "Vui lòng xem lại và chấp nhận trước khi tải tài liệu lên qua liên kết này.",
      checkboxLabel:
        "Tôi xác nhận rằng tôi được phép gửi các tài liệu này và đồng ý rằng Polaris chỉ có thể lưu trữ, phân tích chúng trong phạm vi cần thiết cho không gian chăm sóc của bệnh nhân này. Thỏa thuận này chỉ áp dụng cho lần gửi này và không cho phép sử dụng cho nghiên cứu hoặc cải thiện mô hình.",
      requiredMessage: "Chấp nhận thỏa thuận tải lên trước khi thêm tệp.",
    },
  },
  landing: {
    meta: {
      titleTemplate:
        "{app} | Trợ lý Sức khỏe AI cho Bệnh nhân & Người chăm sóc",
      description:
        "Trao quyền cho hành trình chăm sóc sức khỏe của bạn với {app}. Hướng dẫn chăm sóc, kết nối thử nghiệm lâm sàng, ý kiến thứ hai do người chăm sóc thực hiện, nghiên cứu chuyên sâu và hỗ trợ hội đồng u bướu phân tử.",
      keywords:
        "AI y tế, hướng dẫn chăm sóc, thử nghiệm lâm sàng, ý kiến thứ hai, nghiên cứu chuyên sâu, hội đồng u bướu phân tử, quản lý hồ sơ y tế, hỗ trợ người chăm sóc, Polaris Health",
    },
    hero: {
      badge: "Trao quyền cho Bệnh nhân & Người chăm sóc",
      title: "Phân tích Lâm sàng Cá nhân hóa dựa trên AI",
      highlight:
        "Hành trình Sức khỏe của Bạn, Được tiếp sức bởi Thông tin từ AI.",
      description:
        "Polaris giúp bệnh nhân và gia đình sắp xếp hồ sơ, hiểu hướng dẫn chăm sóc, tìm thử nghiệm lâm sàng và làm việc với người chăm sóc có thể thực hiện các đánh giá nâng cao như Ý kiến thứ hai, Nghiên cứu chuyên sâu và Hội đồng u bướu phân tử.",
      primaryCta: "Bắt đầu Hành trình của Bạn",
      secondaryCta: "Polaris Giúp đỡ Như thế nào",
      trustBadges: [
        "Bắt đầu miễn phí",
        "Tặng điểm khi đăng ký",
        "Kiểm soát quyền riêng tư và bảo mật với lựa chọn sử dụng dữ liệu minh bạch",
        "Đóng góp R&D tự nguyện (có thể nhận thù lao)",
      ],
    },
    patients: {
      badge: "Dành cho Bệnh nhân & Gia đình",
      heading: "Bắt đầu với các công cụ bệnh nhân có thể dùng trực tiếp.",
      description:
        "Bệnh nhân có lộ trình rõ ràng hơn qua hướng dẫn chăm sóc, kết nối thử nghiệm lâm sàng và các chương trình đóng góp nghiên cứu tự nguyện. Các công cụ đánh giá lâm sàng nâng cao vẫn có sẵn thông qua người chăm sóc được mời.",
      cta: "Bắt đầu hành trình của bạn",
      features: {
        aiCompanion: {
          title: "Hướng dẫn chăm sóc",
          description:
            "Đối chiếu hồ sơ của bạn với các lộ trình hướng dẫn dựa trên bằng chứng, xem thông tin nào đã được sử dụng và chuyển kết quả thành câu hỏi cho đội ngũ chăm sóc của bạn.",
        },
        supportTeam: {
          title: "Thử nghiệm lâm sàng",
          description:
            "Tìm các nghiên cứu đang tuyển người có thể phù hợp với chẩn đoán, dấu ấn sinh học, địa điểm và lịch sử điều trị của bạn, rồi xem chi tiết điều kiện tham gia trước khi trao đổi lựa chọn với bác sĩ.",
        },
        documentHub: {
          title: "Đóng góp nghiên cứu",
          description:
            "Chọn chia sẻ dữ liệu đã khử định danh với các chương trình nghiên cứu được phê duyệt, kiểm soát sự đồng ý và theo dõi thù lao khi có chiến dịch.",
        },
      },
    },
    caregivers: {
      badge: "Công cụ lâm sàng chỉ dành cho người chăm sóc",
      heading:
        "Phân tích cho người chăm sóc kết nối kế hoạch ung bướu với hỗ trợ hằng ngày.",
      description:
        "Gia đình, người hỗ trợ và người chăm sóc chuyên nghiệp có thể xem bối cảnh hướng dẫn ung bướu NCCN cùng hướng dẫn chăm sóc hỗ trợ cho người chăm sóc, rồi cùng bệnh nhân chuẩn bị câu hỏi và hành động chăm sóc an toàn hơn.",
      cta: "Tham gia Nhóm người chăm sóc",
      features: {
        guidelineAnalysis: {
          title: "Phân tích hướng dẫn cho người chăm sóc",
          description:
            "Xem chẩn đoán, giai đoạn, dấu ấn sinh học, hướng điều trị và dòng thời gian cùng danh sách theo dõi dựa trên hướng dẫn chăm sóc, các bước chuẩn bị và câu hỏi của người chăm sóc.",
        },
        monitor: {
          title: "Ý kiến thứ hai",
          description:
            "Xem xét hồ sơ bệnh nhân, bối cảnh hướng dẫn và kế hoạch điều trị hiện tại để xác định lựa chọn thay thế, chi tiết có thể bị bỏ sót và điểm thảo luận với đội ngũ điều trị.",
        },
        coordinate: {
          title: "Nghiên cứu chuyên sâu",
          description:
            "Thực hiện nghiên cứu tập trung về một câu hỏi lâm sàng và nhận bản tổng hợp có nguồn dẫn mà người chăm sóc có thể dùng để chuẩn bị cho cuộc hẹn hoặc trao đổi với chuyên gia.",
        },
        assistant: {
          title: "Hội đồng u bướu phân tử",
          description:
            "Kết hợp kết quả bệnh lý và gen học thành một đánh giá có cấu trúc về dấu ấn sinh học, liệu pháp, thử nghiệm và bằng chứng có thể quan trọng với ca bệnh.",
        },
        clinicalTrialMatching: {
          title: "Đối chiếu thử nghiệm lâm sàng",
          description:
            "Đối chiếu chẩn đoán, dấu ấn sinh học, vị trí và lịch sử điều trị của bệnh nhân với các nghiên cứu đang tuyển, sau đó cùng nhóm lâm sàng xem xét mức độ phù hợp và chi tiết điều kiện tham gia.",
        },
      },
    },
    howItWorks: {
      heading: "Bắt đầu thật đơn giản",
      description:
        "Không cần cài đặt phức tạp. Chỉ vài bước nhẹ nhàng để bắt đầu kết nối và sẻ chia.",
      steps: {
        create: {
          step: "1",
          title: "Tạo tài khoản",
          description:
            "Đăng ký làm bệnh nhân hoặc thành viên nhóm người chăm sóc rất nhanh chóng - chỉ mất chưa đầy hai phút.",
        },
        connect: {
          step: "2",
          title: "Kết nối vòng tròn chăm sóc của bạn",
          description:
            "Bệnh nhân có thể mời gia đình, bạn bè hoặc thành viên nhóm người chăm sóc tham gia vòng tròn của họ. Thành viên nhóm người chăm sóc chỉ cần chấp nhận lời mời để kết nối.",
        },
        manage: {
          step: "3",
          title: "Cùng quản lý hành trình sức khỏe",
          description:
            "Bắt đầu tải lên tài liệu, theo dõi triệu chứng, nhắn tin bảo mật và nhận những lời khuyên hữu ích từ AI.",
        },
      },
    },
    cta: {
      heading: "Bắt đầu sắp xếp hành trình chăm sóc của bạn ngay hôm nay.",
      description:
        "Dùng Polaris để sắp xếp hồ sơ, chuẩn bị câu hỏi và tìm hiểu thông tin thử nghiệm lâm sàng cần được xác minh với nhóm chăm sóc và các cơ sở thử nghiệm.",
      primaryCta: "Bắt đầu miễn phí",
      secondaryCta: "Đăng nhập",
      footnote:
        "Miễn phí bắt đầu • Không cần thẻ tín dụng • Bạn hoàn toàn làm chủ",
    },
    footer: {
      description:
        "Giúp bạn và người thân sắp xếp thông tin sức khỏe, chuẩn bị câu hỏi và phối hợp việc theo dõi với nhóm chăm sóc.",
      product: {
        title: "Sản phẩm",
        links: {
          patients: "Dành cho Bệnh nhân & Gia đình",
          support: "Dành cho Nhóm người chăm sóc",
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
          help: "Trung tâm trợ giúp",
          contact: "Liên hệ",
        },
      },
      legal:
        "© {year} {app}. Polaris là sản phẩm của DPATH PTE. LTD., một công ty tại Singapore. Bảo lưu mọi quyền. Dịch vụ này chỉ dành cho mục đích thông tin và không thay thế cho lời khuyên, chẩn đoán hoặc điều trị y tế chuyên nghiệp. Luôn tìm kiếm lời khuyên của bác sĩ hoặc chuyên gia y tế nếu có bất kỳ câu hỏi nào liên quan đến tình trạng sức khỏe.",
    },
  },
  emails: {
    footerCopyright: "© 2025 Polaris. Bảo lưu mọi quyền.",
    verification: {
      subject: "Xác minh tài khoản Polaris của bạn",
      heroTitle: "Chào mừng bạn đến với Polaris",
      heroSubtitle: "Hành trình chăm sóc sức khỏe của bạn bắt đầu tại đây",
      heading: "Xác minh địa chỉ email của bạn",
      greeting: "Xin chào {name},",
      intro:
        "Cảm ơn bạn đã đăng ký Polaris! Để hoàn tất đăng ký và bắt đầu quản lý thông tin sức khỏe của mình, vui lòng xác minh địa chỉ email của bạn bằng cách nhấp vào nút bên dưới.",
      action: "Xác minh địa chỉ email",
      copyInstruction:
        "Hoặc sao chép và dán liên kết này vào trình duyệt của bạn:",
      expiryLabel: "Quan trọng:",
      expiryDetail:
        "Liên kết xác minh này sẽ hết hạn sau 24 giờ vì lý do bảo mật.",
      ignore:
        "Nếu bạn không tạo tài khoản với Polaris, vui lòng bỏ qua email này.",
    },
    passwordReset: {
      subject: "Đặt lại mật khẩu Polaris của bạn",
      heroTitle: "Đặt lại mật khẩu",
      heroSubtitle: "Bảo mật tài khoản của bạn",
      heading: "Đặt lại mật khẩu của bạn",
      greeting: "Xin chào {name},",
      intro:
        "Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu tài khoản Polaris của bạn. Nếu bạn thực hiện yêu cầu này, vui lòng nhấp vào nút bên dưới để tạo mật khẩu mới.",
      action: "Đặt lại mật khẩu",
      copyInstruction:
        "Hoặc sao chép và dán liên kết này vào trình duyệt của bạn:",
      expiryLabel: "Thông báo bảo mật:",
      expiryDetail:
        "Liên kết đặt lại mật khẩu này sẽ hết hạn sau 1 giờ để bảo vệ bạn.",
      ignore:
        "Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này. Tài khoản của bạn vẫn được an toàn.",
      supportNote:
        "Nếu bạn cần hỗ trợ thêm, vui lòng liên hệ với nhóm người chăm sóc của chúng tôi.",
    },
    taskReminder: {
      common: {
        greeting: "Xin chào {name},",
        labels: {
          task: "Công việc",
          due: "Hạn chót",
          priority: "Ưu tiên",
          category: "Danh mục",
          notes: "Ghi chú",
          createdBy: "Người tạo",
        },
        cta: "Xem công việc",
        signature: "Trân trọng,\nNhóm Polaris",
      },
      created: {
        subject: "Công việc mới: {title}",
        heading: "Đã thêm công việc mới",
        intro: "Một công việc mới đã được thêm vào:",
        introWithCreator: "Một công việc mới đã được thêm bởi {creator}:",
        closing: "Bạn có thể xem và quản lý công việc này bất cứ lúc nào.",
      },
      dueSoon: {
        subject: "Nhắc nhở: {title} sẽ hết hạn sau 24 giờ",
        heading: "Công việc sắp đến hạn",
        intro: "Đây là lời nhắc rằng công việc sau đây sẽ hết hạn sau 24 giờ:",
        closing: "Đừng quên hoàn thành công việc này trước thời hạn!",
      },
      dueUrgent: {
        subject: "Khẩn cấp: {title} sẽ hết hạn sau 1 giờ",
        heading: "Nhắc nhở công việc khẩn cấp",
        intro: "Công việc này sẽ hết hạn sau 1 giờ:",
        closing: "Vui lòng hoàn thành công việc này càng sớm càng tốt!",
      },
    },
    templates: {
      message_received: {
        subject: "Tin nhắn bảo mật mới trong Polaris",
        html: '<div><p>Một tin nhắn bảo mật mới đang chờ trong Polaris.</p><p><strong>Đã gửi:</strong> {{sentTime}}</p><p>Để bảo vệ quyền riêng tư, nội dung tin nhắn chỉ có sau khi bạn đăng nhập.</p><p><a href="{{messageUrl}}">Xem tin nhắn bảo mật</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Một tin nhắn bảo mật mới đang chờ trong Polaris (đã gửi {{sentTime}}).\nĐể bảo vệ quyền riêng tư, nội dung tin nhắn chỉ có sau khi bạn đăng nhập.\nXem tin nhắn bảo mật: {{messageUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_invitation_sent: {
        subject:
          "{{patientName}} đã mời bạn tham gia nhóm người chăm sóc của họ",
        html: '<div><p>Xin chào {{caregiverName}},</p><p>{{patientName}} đã mời bạn tham gia nhóm người chăm sóc của họ trên Polaris.</p><p>Vai trò: {{relationship}}</p><p>Lời mời hết hạn: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Chấp nhận lời mời</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{caregiverName}},\n{{patientName}} đã mời bạn tham gia nhóm người chăm sóc của họ.\nVai trò: {{relationship}}\nLời mời hết hạn: {{expirationDate}}\nChấp nhận: {{acceptInvitationUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} đã chấp nhận lời mời của bạn",
        html: '<div><p>Xin chào {{patientName}},</p><p>{{caregiverName}} đã chấp nhận lời mời của bạn.</p><p>Email: {{caregiverEmail}}</p><p>Mối quan hệ: {{relationship}}</p><p><a href="{{caregiversUrl}}">Quản lý nhóm người chăm sóc</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{patientName}},\n{{caregiverName}} đã chấp nhận lời mời của bạn.\nEmail: {{caregiverEmail}}\nMối quan hệ: {{relationship}}\nQuản lý: {{caregiversUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} đã hủy lời mời của bạn",
        html: "<div><p>Xin chào {{caregiverName}},</p><p>{{patientName}} đã hủy lời mời tham gia nhóm người chăm sóc của họ dành cho bạn.</p><p>Nếu điều này có vẻ bất ngờ, vui lòng liên hệ trực tiếp với họ.</p><p>Trân trọng,<br/>Nhóm Polaris</p></div>",
        text: "Xin chào {{caregiverName}},\n{{patientName}} đã hủy lời mời tham gia nhóm người chăm sóc của họ dành cho bạn.\nNếu điều này có vẻ bất ngờ, vui lòng liên hệ trực tiếp với họ.\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_invitation_resent: {
        subject:
          "Nhắc nhở: {{patientName}} đã mời bạn tham gia nhóm người chăm sóc của họ",
        html: '<div><p>Xin chào {{caregiverName}},</p><p>Đây là lời nhắc rằng {{patientName}} đã mời bạn tham gia nhóm người chăm sóc của họ.</p><p>Vai trò: {{relationship}}</p><p>Lời mời hết hạn: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Chấp nhận lời mời</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{caregiverName}},\nNhắc nhở: {{patientName}} đã mời bạn tham gia nhóm người chăm sóc của họ.\nVai trò: {{relationship}}\nLời mời hết hạn: {{newExpirationDate}}\nChấp nhận: {{acceptInvitationUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_permission_updated: {
        subject: "Quyền của bạn đối với {{patientName}} đã được cập nhật",
        html: '<div><p>Xin chào {{caregiverName}},</p><p>{{patientName}} đã cập nhật quyền của bạn.</p><p>Trước đó: {{previousPermission}}</p><p>Mới: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Mở không gian làm việc hỗ trợ</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{caregiverName}},\n{{patientName}} đã cập nhật quyền của bạn.\nTrước đó: {{previousPermission}}\nMới: {{newPermission}}\nMở không gian làm việc: {{supportWorkspaceUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_access_revoked: {
        subject: "Quyền truy cập của bạn đối với {{patientName}} đã bị thu hồi",
        html: "<div><p>Xin chào {{caregiverName}},</p><p>{{patientName}} đã thu hồi quyền truy cập của bạn vào thông tin sức khỏe của họ.</p><p>Nếu điều này là bất ngờ, vui lòng liên hệ trực tiếp với họ.</p><p>Trân trọng,<br/>Nhóm Polaris</p></div>",
        text: "Xin chào {{caregiverName}},\n{{patientName}} đã thu hồi quyền truy cập của bạn vào thông tin sức khỏe của họ.\nNếu điều này là bất ngờ, vui lòng liên hệ trực tiếp với họ.\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_manage_access_approved: {
        subject:
          "{{patientName}} đã phê duyệt yêu cầu truy cập quản lý của bạn",
        html: '<div><p>Xin chào {{caregiverName}},</p><p>{{patientName}} đã phê duyệt yêu cầu truy cập quản lý của bạn. Bây giờ bạn có thể quản lý tài liệu, tin nhắn và công việc.</p><p><a href="{{supportWorkspaceUrl}}">Mở không gian làm việc hỗ trợ</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{caregiverName}},\n{{patientName}} đã phê duyệt yêu cầu truy cập quản lý của bạn. Bây giờ bạn có thể quản lý tài liệu, tin nhắn và công việc.\nMở không gian làm việc: {{supportWorkspaceUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} đã từ chối yêu cầu truy cập quản lý của bạn",
        html: '<div><p>Xin chào {{caregiverName}},</p><p>{{patientName}} đã từ chối yêu cầu truy cập quản lý của bạn. Bạn vẫn có quyền truy cập chỉ xem.</p><p><a href="{{supportWorkspaceUrl}}">Mở không gian làm việc hỗ trợ</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{caregiverName}},\n{{patientName}} đã từ chối yêu cầu truy cập quản lý của bạn. Bạn vẫn có quyền truy cập chỉ xem.\nMở không gian làm việc: {{supportWorkspaceUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} đã yêu cầu truy cập quản lý",
        html: '<div><p>Xin chào {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) đã yêu cầu quyền truy cập cấp quản lý để giúp phân loại tài liệu và công việc.</p><p><a href="{{dashboardUrl}}">Xem xét yêu cầu</a></p><p>Nếu bạn đã phản hồi, bạn có thể bỏ qua email này.</p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) đã yêu cầu quyền truy cập cấp quản lý để giúp phân loại tài liệu và công việc.\nXem xét yêu cầu: {{dashboardUrl}}\nNếu bạn đã phản hồi, bạn có thể bỏ qua email này.\n\nTrân trọng,\nNhóm Polaris",
      },
      manage_access_request_decision: {
        subject: "Yêu cầu truy cập quản lý của bạn đã được {{decision}}",
        html: '<div><p>Xin chào {{caregiverName}},</p><p>Yêu cầu truy cập quản lý của bạn dành cho {{patientName}} đã được {{decision}}.</p><p><a href="{{dashboardUrl}}">Mở không gian làm việc</a></p><p>Trân trọng,<br/>Nhóm Polaris</p></div>',
        text: "Xin chào {{caregiverName}},\nYêu cầu truy cập quản lý của bạn dành cho {{patientName}} đã được {{decision}}.\nMở không gian làm việc: {{dashboardUrl}}\n\nTrân trọng,\nNhóm Polaris",
      },
    },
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
      description:
        "Đăng nhập để tiếp tục hành trình chăm sóc sức khỏe của bạn.",
      button: "Đăng nhập",
      buttonLoading: "Đang đăng nhập…",
      noAccount: "Chưa có tài khoản?",
      noAccountCta: "Tạo tài khoản mới",
    },
    signUp: {
      title: "Đăng ký tài khoản",
      description:
        "Tham gia cộng đồng để nhận thông tin sức khỏe và hỗ trợ được cá nhân hóa. Bắt đầu hoàn toàn miễn phí.",
      roleLegend: "Bạn tham gia với vai trò nào?",
      roleHelper:
        "Thông tin này giúp chúng tôi cá nhân hóa trải nghiệm cho bạn. 'Nhóm người chăm sóc' bao gồm gia đình, bạn bè và những người tham gia chăm sóc.",
      roles: {
        patient: {
          label: "Tôi là Bệnh nhân hoặc Người nhà",
          description:
            "Tôi đang tìm kiếm hỗ trợ sức khỏe cho bản thân hoặc người thân.",
        },
        caregiver_support: {
          label: "Tôi là Người hỗ trợ / Chăm sóc",
          description: "Tôi tham gia để chăm sóc và hỗ trợ người thân yêu.",
        },
      },
      button: "Tạo tài khoản",
      buttonLoading: "Đang tạo tài khoản…",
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
      buttonLoading: "Đang gửi…",
      successToast: "Đã gửi liên kết đặt lại mật khẩu đến email của bạn!",
    },
    resetPassword: {
      title: "Đặt mật khẩu mới",
      description:
        "Tạo mật khẩu mới đủ mạnh cho tài khoản của bạn. Mật khẩu phải có ít nhất 8 ký tự.",
      emailLabel: "Địa chỉ email",
      button: "Đặt lại mật khẩu",
      buttonLoading: "Đang đặt lại…",
      successToast: "Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.",
    },
    betterError: {
      metaTitle: "Lỗi xác thực",
      title: "Lỗi xác thực",
      descriptionFallback:
        "Chúng tôi gặp sự cố khi xử lý yêu cầu của bạn. Vui lòng thử lại hoặc liên hệ chủ ứng dụng nếu sự cố vẫn tiếp diễn.",
      actions: {
        signIn: "Đi tới đăng nhập",
        goHome: "Về trang chủ",
      },
      errorCodeTemplate: "Mã lỗi: {code}",
    },
    completeProfile: {
      title: "Chào mừng! Hãy thiết lập hồ sơ của bạn.",
      titleTemplate: "Xin chào, {name}! Hãy hoàn tất hồ sơ của bạn.",
      description:
        "Chỉ cần thêm vài thông tin nữa thôi, chúng tôi sẽ giúp bạn kết nối tốt hơn với những nguồn lực cần thiết.",
      roleLegend: "Vai trò chính của bạn là gì?",
      roleHelper:
        "Điều này giúp chúng tôi hiểu cách bạn sẽ sử dụng Polaris. Bạn có thể thay đổi sau.",
      button: "Hoàn tất hồ sơ",
      buttonLoading: "Đang lưu…",
      errors: {
        agreementRequired: "Bạn phải đồng ý với các điều khoản và điều kiện.",
        saveFailed: "Chúng tôi chưa thể lưu vai trò của bạn. Vui lòng thử lại.",
      },
    },
    errors: {
      invalidFormData: "Dữ liệu biểu mẫu không hợp lệ.",
      verifyEmailBeforeSignIn:
        "Vui lòng xác minh email của bạn trước khi đăng nhập.",
      resendEmail: "Gửi lại email",
      signInFailed: "Đăng nhập thất bại.",
      invalidLoginMethod: "Phương thức đăng nhập không hợp lệ.",
      unexpectedError: "Đã xảy ra lỗi không mong muốn.",
      signUpSuccessful:
        "Đăng ký thành công! Vui lòng kiểm tra email để lấy liên kết xác minh.",
      didntReceiveIt: "Không nhận được?",
    },
    pageTitles: {
      signIn: "Đăng nhập",
      signUp: "Đăng ký",
    },
    resendVerification: {
      title: "Gửi lại email xác minh",
      description: "Nhập email của bạn để nhận một liên kết xác minh mới.",
      emailLabel: "Địa chỉ email",
      emailPlaceholder: "email@example.com",
      submit: "Gửi email xác minh",
      submitting: "Đang gửi…",
      tipsTitle: "Chưa nhận được email?",
      tips: [
        "Kiểm tra thư mục spam/rác",
        "Đảm bảo email bạn nhập là chính xác",
        "Chờ vài phút để email được gửi đến",
      ],
      alreadyVerified: "Đã xác minh rồi?",
      signInCta: "Đăng nhập",
      success:
        "Đã gửi email xác minh! Vui lòng kiểm tra hộp thư đến và thư rác.",
      invalidEmail: "Vui lòng nhập email hợp lệ",
      failedToSend: "Không thể gửi email xác minh. Vui lòng thử lại.",
    },
  },
  notFound: {
    title: "Không tìm thấy",
    message: "Ôi! Chúng tôi không thể tìm thấy trang đó.",
    content: "Không tìm thấy",
    detail:
      "Có vẻ như trang bạn đang tìm kiếm không tồn tại hoặc có thể đã bị di chuyển. Hãy để chúng tôi giúp bạn quay lại đúng hướng.",
    pageNotFoundDetail: "Không tìm thấy trang được yêu cầu.",
  },
  errors: {
    unexpected: "Đã xảy ra lỗi không mong muốn.",
    notFound404: "404 Không tìm thấy",
    error: "Lỗi",
    generic: "Đã xảy ra lỗi",
    operationFailed: "Thao tác thất bại",
    serverConfiguration: "Lỗi cấu hình máy chủ. Vui lòng thử lại.",
    boundary: {
      title: "Rất tiếc! Đã xảy ra lỗi",
      notFoundTitle: "Không tìm thấy trang.",
      unexpectedDetail: "Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.",
      stackTrace: "Chi tiết lỗi",
    },
  },
  validation: {
    password: {
      required: "Yêu cầu mật khẩu.",
      minLength: "Mật khẩu phải có ít nhất 8 ký tự.",
      maxLength: "Mật khẩu phải ít hơn 32 ký tự.",
    },
    name: {
      required: "Yêu cầu tên.",
      minLength: "Tên phải có ít nhất 3 ký tự.",
    },
    adminName: {
      minLength: "Tên phải có ít nhất 2 ký tự.",
      maxLength: "Tên phải ít hơn 120 ký tự.",
    },
    email: {
      required: "Email là bắt buộc.",
      tooLong: "Email phải dưới 190 ký tự.",
      invalid: "Địa chỉ email không hợp lệ.",
    },
    token: {
      required: "Token là bắt buộc.",
    },
    agreement: {
      required: "Bạn phải đồng ý với điều khoản và điều kiện.",
    },
    auth: {
      invalidProvider: "Nhà cung cấp đăng nhập không hợp lệ.",
      passwordConfirmationMismatch:
        "Mật khẩu mới và xác nhận mật khẩu không khớp.",
    },
    todos: {
      titleRequired: "Tiêu đề công việc là bắt buộc.",
      titleMinLength: "Tiêu đề công việc phải có ít nhất 10 ký tự.",
      titleMaxLength: "Tiêu đề công việc phải ít hơn 255 ký tự.",
      patientIdRequired: "Cần có ID bệnh nhân hợp lệ.",
      dueDateFuture: "Ngày đến hạn phải ở trong tương lai.",
    },
    patientInsights: {
      numberInvalid: "Vui lòng nhập số hợp lệ.",
      valueRequired: "Giá trị là bắt buộc.",
      observationDateRequired: "Ngày quan sát là bắt buộc.",
      dateInvalid: "Vui lòng nhập ngày hợp lệ.",
      biomarkerNameRequired: "Vui lòng nhập tên dấu ấn sinh học.",
      biomarkerNameTooLong: "Tên dấu ấn sinh học quá dài.",
      unitTooLong: "Đơn vị phải có tối đa 24 ký tự.",
      minCannotExceedMax: "Giá trị tối thiểu không thể vượt quá tối đa.",
      categoryRequired: "Vui lòng chọn danh mục.",
      categoryTooLong: "Danh mục quá dài.",
      symptomTooLong: "Vui lòng giữ tên triệu chứng ngắn gọn.",
      severityInvalid: "Vui lòng chọn mức độ.",
      noteTooLong: "Vui lòng giữ ghi chú dưới 2000 ký tự.",
      noteOrSymptomRequired: "Hãy thêm ghi chú hoặc triệu chứng để ghi nhận.",
    },
    adminPatients: {
      patientNameRequired: "Tên bệnh nhân là bắt buộc.",
      patientRequired: "Bệnh nhân là bắt buộc.",
      patientIdRequired: "ID bệnh nhân là bắt buộc.",
      supportConnectionRequired: "Kết nối hỗ trợ là bắt buộc.",
      relationshipIdRequired: "ID quan hệ là bắt buộc.",
      keepUnder190: "Vui lòng giữ dưới 190 ký tự.",
      languageTooLong: "Ngôn ngữ phải ít hơn 80 ký tự.",
      dateFormatYyyyMmDd: "Hãy dùng định dạng YYYY-MM-DD.",
      permissionLevelRequired: "Vui lòng chọn mức quyền.",
      relationshipTooLong: "Quan hệ phải ít hơn 120 ký tự.",
    },
    file: {
      required: "Tệp là bắt buộc.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Tên người chăm sóc là bắt buộc.",
      caregiverRequired: "Người chăm sóc là bắt buộc.",
      caregiverIdRequired: "Mã người chăm sóc là bắt buộc.",
      connectionRequired: "Kết nối là bắt buộc.",
      relationshipIdRequired: "Mã kết nối là bắt buộc.",
      roleRequired: "Vui lòng chọn vai trò.",
      permissionLevelRequired: "Vui lòng chọn cấp quyền.",
      relationshipTooLong: "Mối quan hệ phải dưới 120 ký tự.",
    },
    adminUsers: {
      userIdRequired: "Mã người dùng là bắt buộc.",
      amountRequired: "Số lượng là bắt buộc.",
      amountInvalid: "Vui lòng nhập số nguyên.",
      amountCannotBeZero: "Số lượng không được bằng không.",
      amountTooLarge: "Số lượng quá lớn.",
      reasonRequired: "Lý do là bắt buộc.",
      reasonTooLong: "Lý do phải dưới 190 ký tự.",
    },
  },
  todos: {
    title: "Việc cần làm",
    viewAllTasks: "Xem tất cả công việc",
    addTask: "Thêm việc mới",
    createTaskTitle: "Tạo công việc mới",
    createTaskDescription:
      "Thêm công việc mới với chi tiết, mức độ ưu tiên và hạn hoàn thành.",
    assignedPatientRequired: "Bạn cần được gán một bệnh nhân để tạo công việc.",
    summary: {
      caughtUp: "Bạn đã hoàn thành hết rồi.",
      pendingTemplate: "Việc đang mở: {pending}",
      pendingOverdueTemplate: "Đang mở: {pending} · Quá hạn: {overdue}",
    },
    emptyState: {
      title: "Chưa có công việc nào",
      description: "Thêm một công việc để bắt đầu theo dõi kế hoạch chăm sóc.",
    },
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
      addingTask: "Đang thêm…",
      patient: "Bệnh nhân",
      selectPatient: "Chọn bệnh nhân",
    },
    errors: {
      patientRequired: "Bắt buộc chọn bệnh nhân.",
      todoNotFound: "Không tìm thấy việc.",
      accessDenied: "Từ chối truy cập.",
    },
    apiErrors: {
      todoIdRequired: "Cần có ID việc.",
    },
    item: {
      overdueBy: "Quá hạn",
      overdueByTemplate: "Quá hạn {distance}",
      dueToday: "Hạn hôm nay",
      due: "Hạn",
      dueTemplate: "Hạn {distance}",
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
      dashboard: "Trang chủ",
      users: "Người dùng",
      patients: "Bệnh nhân",
      systemSettings: "Cài đặt hệ thống",
      roles: "Vai trò",
      permissions: "Quyền",
      settings: "Cài đặt",
      cache: "Quản lý bộ nhớ đệm",
      auditLog: "Nhật ký kiểm toán",
      caregivers: "Người chăm sóc",
    },
    userMenu: {
      accountSettings: "Cài đặt tài khoản",
      logout: "Đăng xuất",
      avatarAlt: "Ảnh đại diện người dùng",
    },
    cache: {
      description: "Quản lý và theo dõi hiệu năng và lưu trữ bộ nhớ đệm LLM",
      actions: {
        refresh: "Làm mới",
        clearExpired: "Xóa hết hạn",
        clearAll: "Xóa tất cả",
      },
      dialogs: {
        clearExpired: {
          title: "Xóa các mục đã hết hạn?",
          description: "Xóa các hàng bộ nhớ đệm đã quá thời hạn hết hạn.",
        },
        clearAll: {
          title: "Xóa tất cả mục bộ nhớ đệm?",
          description:
            "Xóa mọi mục bộ nhớ đệm LLM. Điều này có thể làm tăng độ trễ và chi phí cho đến khi bộ nhớ đệm được làm ấm lại.",
        },
        clearNamespace: {
          title: "Xóa không gian tên?",
          descriptionTemplate:
            "Thao tác này sẽ xóa tất cả mục bộ nhớ đệm trong {namespace}.",
        },
      },
      metrics: {
        namespaces: "Không gian tên",
        totalEntries: "Tổng mục",
        expiredEntries: "Mục hết hạn",
        totalSize: "Tổng dung lượng",
      },
      table: {
        title: "Không gian tên bộ nhớ đệm",
        headers: {
          namespace: "Không gian tên",
          entries: "Mục",
          expired: "Hết hạn",
          size: "Dung lượng",
          lastUpdated: "Cập nhật lần cuối",
          nextExpiry: "Hết hạn tiếp theo",
          actions: "Hành động",
        },
        empty: "Không tìm thấy mục bộ nhớ đệm.",
      },
    },
    patients: {
      create: {
        title: "Bệnh nhân mới",
        description: "Tạo hồ sơ bệnh nhân mới",
        addPatient: "Thêm bệnh nhân",
        fullName: "Họ và tên",
        email: "Email",
        preferredName: "Tên gọi",
        preferredLanguage: "Ngôn ngữ ưu tiên",
        primaryDiagnosis: "Chẩn đoán chính",
        diagnosisStage: "Giai đoạn chẩn đoán",
        careFacility: "Cơ sở điều trị",
        oncologyLead: "Bác sĩ ung bướu phụ trách",
        dateOfBirth: "Ngày sinh",
        cancel: "Hủy",
        create: "Tạo bệnh nhân",
        creating: "Đang tạo bệnh nhân…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Không bắt buộc",
        },
        toasts: {
          added: "Đã thêm bệnh nhân.",
          saveFailed: "Không thể lưu bệnh nhân.",
        },
      },
      edit: {
        title: "Chỉnh sửa bệnh nhân",
        description: "Cập nhật thông tin bệnh nhân",
        save: "Lưu thay đổi",
        saving: "Đang lưu…",
        trigger: "Chỉnh sửa hồ sơ",
        toasts: {
          updated: "Đã cập nhật bệnh nhân.",
          updateFailed: "Không thể cập nhật bệnh nhân.",
        },
      },
      pageTitle: "Bệnh nhân",
      activeRecordsTemplate: {
        singular: "1 hồ sơ đang hoạt động.",
        pluralTemplate: "{count} hồ sơ đang hoạt động.",
      },
      toasts: {
        deleted: "Đã xóa bệnh nhân.",
        deleteFailed: "Không thể xóa bệnh nhân.",
      },
      apiErrors: {
        "email-already-exists": "Đã tồn tại người dùng với email đó.",
        "email-already-in-use": "Một người dùng khác đã sử dụng email đó.",
        "patient-delete-failed":
          "Xóa bệnh nhân thất bại. Vui lòng thử lại hoặc liên hệ hỗ trợ.",
        "patient-load-failed":
          "Không thể tải thông tin bệnh nhân. Vui lòng thử lại.",
        "patient-not-found": "Không tìm thấy bệnh nhân.",
        "support-email-required": "Cần có email của nhóm người chăm sóc.",
        "support-email-not-caregiver":
          "Email đó thuộc tài khoản không phải người chăm sóc.",
        "support-member-create-failed":
          "Không thể tạo thành viên nhóm người chăm sóc.",
        "support-connection-already-exists":
          "Thành viên nhóm người chăm sóc này đã có kết nối.",
        "support-connection-load-failed": "Không thể tải kết nối hỗ trợ.",
        "support-connection-not-found": "Không tìm thấy kết nối hỗ trợ.",
      },
      detail: {
        joinedTemplate: "Đã tham gia {relative}",
        lastUpdatedTemplate: "Cập nhật lần cuối {relative}",
        supportTeamDescription:
          "Quản lý quyền truy cập và lời mời của nhóm người chăm sóc.",
        supportTeamEmpty: "Chưa có thành viên hỗ trợ nào.",
        deleteRecord: "Xóa hồ sơ bệnh nhân",
      },
      support: {
        table: {
          headers: {
            supportMember: "Thành viên hỗ trợ",
            relationship: "Mối quan hệ",
            permissions: "Quyền",
            status: "Trạng thái",
            invited: "Đã mời",
            actions: "Hành động",
          },
          fallbackSupportMember: "Thành viên hỗ trợ",
        },
        removeDialog: {
          title: "Xóa thành viên hỗ trợ?",
          description:
            "Họ sẽ mất quyền truy cập vào bệnh nhân này ngay lập tức.",
        },
        toasts: {
          removed: "Đã xóa thành viên hỗ trợ.",
          removeFailed: "Không thể xóa thành viên.",
        },
        add: {
          trigger: "Thêm thành viên hỗ trợ",
          title: "Mời người chăm sóc",
          description:
            "Kết nối người chăm sóc, thành viên gia đình hoặc bác sĩ với bệnh nhân này.",
          fields: {
            relationship: "Mối quan hệ (không bắt buộc)",
            permissions: "Quyền truy cập",
            status: "Trạng thái",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "VD: Chị gái, Bác sĩ ung bướu",
            accessLevel: "Chọn cấp quyền",
            status: "Chọn trạng thái",
          },
          accessLevels: {
            view: "Chỉ xem",
            edit: "Có thể quản lý",
          },
          statuses: {
            pending: "Đang chờ",
            accepted: "Đã chấp nhận",
            revoked: "Đã thu hồi",
          },
          actions: {
            invite: "Mời hỗ trợ",
            inviting: "Đang mời…",
          },
          toasts: {
            added: "Đã thêm thành viên hỗ trợ.",
            addFailed: "Không thể thêm thành viên hỗ trợ.",
          },
        },
        edit: {
          title: "Chỉnh sửa quyền truy cập",
          descriptionTemplate: "Điều chỉnh quyền hoặc trạng thái cho {name}.",
          supportMemberFallback: "thành viên hỗ trợ",
          fields: {
            relationship: "Mối quan hệ (không bắt buộc)",
            permissions: "Quyền truy cập",
            status: "Trạng thái",
          },
          placeholders: {
            relationship: "VD: Chị gái",
            accessLevel: "Chọn cấp quyền",
            status: "Chọn trạng thái",
          },
          accessLevels: {
            view: "Chỉ xem",
            edit: "Có thể quản lý",
          },
          statuses: {
            pending: "Đang chờ",
            accepted: "Đã chấp nhận",
            revoked: "Đã thu hồi",
          },
          actions: {
            save: "Lưu",
            saving: "Đang lưu…",
          },
          toasts: {
            updated: "Đã cập nhật thành viên hỗ trợ.",
            updateFailed: "Không thể cập nhật thành viên hỗ trợ.",
          },
        },
      },
      table: {
        emptyMessage: "Chưa có bệnh nhân nào.",
        notAvailable: "—",
        search: {
          placeholder: "Tìm theo tên hoặc email",
          ariaLabel: "Tìm kiếm bệnh nhân",
          clearFilterAriaLabel: "Xóa bộ lọc",
        },
        columns: {
          patient: "Bệnh nhân",
          diagnosis: "Chẩn đoán",
          supportTeam: "Người chăm sóc",
          createdAt: "Ngày tạo",
          preferredTemplate: "Ưu tiên: {name}",
        },
        supportTeam: {
          activeTemplate: "Đang hoạt động: {count}",
          pendingTemplate: "Đang chờ: {count}",
        },
        actions: {
          open: "Mở",
          remove: "Xóa",
        },
        deleteDialog: {
          title: "Xóa hồ sơ bệnh nhân?",
          description:
            "Thao tác này sẽ xóa bệnh nhân, tài liệu và các kết nối hỗ trợ của họ. Hành động này không thể hoàn tác.",
          cancel: "Hủy",
          confirm: "Xóa",
        },
      },
    },
    users: {
      table: {
        emptyMessage: "Không tìm thấy người dùng.",
        selection: {
          selectAllAria: "Chọn tất cả",
          selectRowAria: "Chọn hàng",
        },
        search: {
          placeholder: "Tìm theo tên",
          ariaLabel: "Tìm theo tên",
          clearFilterAriaLabel: "Xóa bộ lọc",
        },
        columns: {
          user: "Người dùng",
          id: "ID",
          role: "Vai trò",
          proxyOwner: "Chủ sở hữu ủy quyền",
          proxyStatus: "Trạng thái ủy quyền",
          status: "Trạng thái",
          emailVerified: "Đã xác minh Email",
          createdAt: "Ngày tạo",
          credits: "Tín dụng",
          rowActions: "Thao tác",
        },
        roles: {
          admin: "Quản trị viên",
          user: "Người dùng",
        },
        status: {
          active: "Hoạt động",
          banned: "Đã cấm",
        },
        proxy: {
          badge: "Ủy quyền",
          ownerLabel: "Chủ sở hữu",
          noOwner: "Không có chủ sở hữu",
          status: {
            proxy: "Ủy quyền",
            regular: "Thường",
          },
        },
        emailVerified: {
          verified: "Đã xác minh",
          notVerified: "Chưa xác minh",
        },
        reservedTemplate: "{count} đã được giữ",
        deleteDialog: {
          title: "Bạn có chắc chắn không?",
          descriptionTemplate:
            "Hành động này không thể hoàn tác. Sẽ xóa vĩnh viễn {count} người dùng đã chọn{suffix}.",
          suffixPlural: "",
        },
        actions: {
          adjustCredits: "Điều chỉnh tín dụng",
        },
      },
      credits: {
        dialog: {
          reservedTemplate: "{count} đã được giữ",
          titleTemplate: "Điều chỉnh tín dụng cho {name}",
          description:
            "Thêm hoặc trừ tín dụng đã mua. Thao tác này không thay đổi tín dụng dùng thử miễn phí.",
          currentBalance: "Số dư hiện tại",
          amountLabel: "Số lượng điều chỉnh",
          amountHelper: "Sử dụng số dương để thêm tín dụng hoặc số âm để trừ.",
          reasonLabel: "Lý do",
          reasonPlaceholder: "VD: tín dụng bù đắp do gián đoạn dịch vụ",
          submit: "Áp dụng điều chỉnh",
          submitting: "Đang áp dụng…",
        },
        toasts: {
          updated: "Đã cập nhật tín dụng.",
          updateFailed: "Không thể cập nhật tín dụng.",
        },
        apiErrors: {
          forbidden: "Không có quyền truy cập",
          userNotFound: "Không tìm thấy người dùng.",
          insufficientBalance: "Không đủ tín dụng để trừ.",
          unknown: "Đã xảy ra lỗi.",
        },
      },
    },
    dashboard: {
      metaTitle: "Trang chủ",
      breadcrumb: "Trang chủ",
      greetingTemplate: "👋 Xin chào, {name}",
      description:
        "Theo dõi hoạt động đóng góp R&D, chiến dịch, xuất dữ liệu và thanh toán.",
      ...adminDashboardUiFallback,
      metrics: {
        totalCampaigns: {
          title: "Tổng số chiến dịch",
          helper: "Các chương trình đóng góp R&D đang theo dõi",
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
        statuses: {
          draft: "Bản thảo",
          active: "Đang hoạt động",
          paused: "Tạm dừng",
          archived: "Đã lưu trữ",
          completed: "Đã hoàn thành",
        },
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
        description: "Sự kiện đóng góp R&D mới nhất",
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
        statuses: {
          pending: "Đang chờ",
          processing: "Đang xử lý",
          completed: "Đã hoàn thành",
          failed: "Thất bại",
        },
        errors: {
          export_section_required: "Cần chọn ít nhất một phần để xuất dữ liệu.",
          consent_required:
            "Cần có sự đồng ý của bệnh nhân trước khi xuất dữ liệu chiến dịch.",
          unexpected_error: "Lỗi không mong muốn.",
        },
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
        statuses: {
          pending: "Đang chờ",
          processing: "Đang xử lý",
          completed: "Đã hoàn thành",
          failed: "Thất bại",
        },
      },
      toasts: {
        statusUpdated: "Đã cập nhật trạng thái chiến dịch",
        statusUpdateFailed: "Không thể cập nhật trạng thái",
        payoutQueued: "Đã xếp hàng lô thanh toán",
        payoutQueueFailed: "Không thể xếp hàng thanh toán",
        exportRequested: "Đã gửi yêu cầu xuất",
        exportRequestFailed: "Không thể yêu cầu xuất",
      },
      apiErrors: {
        forbidden: "Không có quyền",
        missingIntent: "Thiếu ý định.",
        campaignReferenceMissing: "Thiếu tham chiếu chiến dịch.",
        invalidCampaignStatus: "Trạng thái chiến dịch không hợp lệ.",
        campaignNotFound: "Không tìm thấy chiến dịch.",
        statusRequired: "Trạng thái là bắt buộc.",
        patientReferenceMissing: "Thiếu tham chiếu bệnh nhân.",
        patientConsentRequired:
          "Bệnh nhân không có sự đồng ý đang hoạt động cho chiến dịch này.",
        noPendingRewards:
          "Không có phần thưởng đang chờ xử lý cho chiến dịch này.",
        unsupportedIntent: "Ý định quản trị không được hỗ trợ.",
        internalServerError: "Lỗi máy chủ nội bộ.",
      },
    },
    auditLog: {
      metaTitle: "Nhật ký kiểm toán",
      breadcrumb: "Nhật ký kiểm toán",
      title: "Nhật ký kiểm toán",
      description: "Nhật ký kiểm toán đầy đủ để giám sát tuân thủ và an ninh",
      stats: {
        totalEntries: "Tổng số mục",
        uniqueActors: "Tác nhân duy nhất",
        uniquePatients: "Bệnh nhân duy nhất",
        last24Hours: "24 giờ qua",
      },
      export: {
        title: "Xuất",
        fields: {
          format: "Định dạng",
          actor: "Tác nhân",
          action: "Hành động",
          resourceType: "Loại tài nguyên",
          startDate: "Ngày bắt đầu",
          endDate: "Ngày kết thúc",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Tải xuống bản xuất",
      },
      common: {
        allActors: "Tất cả tác nhân",
        allActions: "Tất cả hành động",
        allResourceTypes: "Tất cả loại",
      },
      filters: {
        title: "Bộ lọc",
        actor: "Tác nhân",
        action: "Hành động",
        resourceType: "Loại tài nguyên",
        patientId: "ID bệnh nhân",
        patientIdPlaceholder: "Nhập ID bệnh nhân",
        clear: "Xóa bộ lọc",
      },
      entries: {
        titleTemplate: "Mục kiểm toán ({total} tổng)",
        empty: "Không có mục kiểm toán nào khớp bộ lọc của bạn.",
        actorSystem: "Hệ thống",
        patientTemplate: "Bệnh nhân: {name} ({email})",
        resourceTemplate: "Tài nguyên: {resourceId}",
        headers: {
          action: "Hành động",
          actor: "Người thực hiện",
          patient: "Bệnh nhân",
          resource: "Tài nguyên",
          date: "Ngày",
        },
      },
      relativeFallback: "gần đây",
    },
    caregivers: {
      pageTitle: "Người chăm sóc",
      activeRecordsTemplate: {
        singular: "1 người chăm sóc.",
        pluralTemplate: "{count} người chăm sóc.",
      },
      toasts: {
        deleted: "Đã xóa người chăm sóc.",
        deleteFailed: "Không thể xóa người chăm sóc.",
      },
      apiErrors: {
        "email-already-exists": "Đã tồn tại người dùng với email này.",
        "email-already-in-use": "Email này đã được người dùng khác sử dụng.",
        "invalid-role": "Vui lòng chọn vai trò hợp lệ cho người chăm sóc.",
        "caregiver-delete-failed":
          "Xóa người chăm sóc thất bại. Vui lòng thử lại hoặc liên hệ hỗ trợ.",
        "caregiver-load-failed":
          "Không thể tải thông tin người chăm sóc. Vui lòng thử lại.",
        "caregiver-not-found": "Không tìm thấy người chăm sóc.",
        "patient-email-required": "Email bệnh nhân là bắt buộc.",
        "patient-not-found": "Không tìm thấy bệnh nhân.",
        "patient-email-not-patient":
          "Email này thuộc về tài khoản không phải bệnh nhân.",
        "connection-already-exists":
          "Người chăm sóc này đã được kết nối với bệnh nhân đó.",
        "connection-load-failed": "Không thể tải kết nối bệnh nhân.",
        "connection-not-found": "Không tìm thấy kết nối bệnh nhân.",
      },
      detail: {
        joinedTemplate: "Tham gia {relative}",
        lastUpdatedTemplate: "Cập nhật lần cuối {relative}",
        roleLabel: "Vai trò",
        statusLabel: "Trạng thái",
        statusActive: "Đang hoạt động",
        statusBanned: "Bị cấm",
        patientsDescription:
          "Quản lý bệnh nhân mà người chăm sóc này có thể truy cập.",
        patientsEmpty: "Chưa có bệnh nhân nào được kết nối.",
        deleteAccount: "Xóa tài khoản người chăm sóc",
      },
      create: {
        title: "Người chăm sóc mới",
        description: "Tạo tài khoản người chăm sóc mới",
        addCaregiver: "Thêm người chăm sóc",
        fullName: "Họ và tên",
        email: "Email",
        role: "Vai trò",
        create: "Tạo người chăm sóc",
        creating: "Đang tạo người chăm sóc…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "Chọn vai trò",
        },
        toasts: {
          added: "Đã thêm người chăm sóc.",
          saveFailed: "Không thể lưu người chăm sóc.",
        },
      },
      edit: {
        trigger: "Chỉnh sửa hồ sơ",
        title: "Chỉnh sửa người chăm sóc",
        description:
          "Cập nhật thông tin người chăm sóc. Thay đổi sẽ áp dụng cho tất cả bệnh nhân được kết nối.",
        save: "Lưu thay đổi",
        saving: "Đang lưu…",
        toasts: {
          updated: "Đã cập nhật người chăm sóc.",
          updateFailed: "Không thể cập nhật người chăm sóc.",
        },
      },
      table: {
        emptyMessage: "Chưa có người chăm sóc nào.",
        notAvailable: "—",
        search: {
          placeholder: "Tìm theo tên hoặc email",
          ariaLabel: "Tìm kiếm người chăm sóc",
          clearFilterAriaLabel: "Xóa bộ lọc",
        },
        columns: {
          caregiver: "Người chăm sóc",
          patients: "Bệnh nhân",
          createdAt: "Ngày tạo",
        },
        patients: {
          activeTemplate: "Đang hoạt động: {count}",
          pendingTemplate: "Đang chờ: {count}",
        },
        actions: {
          open: "Mở",
          remove: "Xóa",
        },
        membershipDialog: {
          title: "Thu hồi tư cách thành viên chuyên nghiệp?",
          description:
            "Người chăm sóc này sẽ mất quyền truy cập vào các công cụ chỉ dành cho thành viên chuyên nghiệp. Dữ liệu bệnh nhân hiện có sẽ không thay đổi.",
          confirm: "Thu hồi tư cách",
        },
        deleteDialog: {
          title: "Xóa tài khoản người chăm sóc?",
          description:
            "Thao tác này sẽ xóa người chăm sóc và các kết nối bệnh nhân của họ. Hành động này không thể hoàn tác.",
          cancel: "Hủy",
          confirm: "Xóa",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Bệnh nhân",
            relationship: "Mối quan hệ",
            permissions: "Quyền truy cập",
            status: "Trạng thái",
            invited: "Đã mời",
            actions: "Thao tác",
          },
        },
        removeDialog: {
          title: "Xóa kết nối bệnh nhân?",
          description: "Họ sẽ mất quyền truy cập bệnh nhân này ngay lập tức.",
        },
        toasts: {
          removed: "Đã xóa kết nối bệnh nhân.",
          removeFailed: "Không thể xóa kết nối.",
        },
        add: {
          trigger: "Thêm bệnh nhân",
          title: "Kết nối bệnh nhân",
          description:
            "Cấp quyền truy cập không gian làm việc của bệnh nhân cho người chăm sóc này.",
          fields: {
            relationship: "Mối quan hệ (không bắt buộc)",
            permissions: "Quyền truy cập",
            status: "Trạng thái",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "VD: Người chăm sóc chính",
            accessLevel: "Chọn cấp quyền",
            status: "Chọn trạng thái",
          },
          accessLevels: {
            view: "Chỉ xem",
            edit: "Có thể quản lý",
          },
          statuses: {
            pending: "Đang chờ",
            accepted: "Đã chấp nhận",
            revoked: "Đã thu hồi",
          },
          actions: {
            connect: "Kết nối bệnh nhân",
            connecting: "Đang kết nối…",
          },
          toasts: {
            added: "Đã kết nối bệnh nhân.",
            addFailed: "Không thể kết nối bệnh nhân.",
          },
        },
        edit: {
          title: "Chỉnh sửa quyền truy cập",
          descriptionTemplate: "Điều chỉnh quyền hoặc trạng thái cho {name}.",
          fields: {
            relationship: "Mối quan hệ (không bắt buộc)",
            permissions: "Quyền truy cập",
            status: "Trạng thái",
          },
          placeholders: {
            relationship: "VD: Người chăm sóc chính",
            accessLevel: "Chọn cấp quyền",
            status: "Chọn trạng thái",
          },
          accessLevels: {
            view: "Chỉ xem",
            edit: "Có thể quản lý",
          },
          statuses: {
            pending: "Đang chờ",
            accepted: "Đã chấp nhận",
            revoked: "Đã thu hồi",
          },
          actions: {
            save: "Lưu",
            saving: "Đang lưu…",
          },
          toasts: {
            updated: "Đã cập nhật kết nối.",
            updateFailed: "Không thể cập nhật kết nối.",
          },
        },
      },
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Không gian hỗ trợ",
      subtitle: {
        caughtUp: "Bạn đã theo kịp mọi thứ.",
        trackingTemplate: "Đang theo dõi {count} bệnh nhân cần được hỗ trợ.",
      },
      welcomeTemplate: "Chào mừng bạn quay lại, {name}",
      welcomeFallbackName: "Đội hỗ trợ",
      severities: {
        critical: "Khẩn cấp",
        high: "Ưu tiên cao",
        medium: "Ưu tiên trung bình",
        low: "Ưu tiên thấp",
      },
      sla: {
        overdue: "SLA quá hạn",
        due: "Hạn SLA trong {time}",
        remaining: "Còn lại {time}",
      },
      stats: {
        patientsInView: {
          label: "Bệnh nhân đang hiển thị",
          help: "Khớp bộ lọc",
        },
        highPriority: {
          label: "Ưu tiên cao",
          help: "Cảnh báo cao hoặc nghiêm trọng",
        },
        unreadMessages: {
          label: "Tin nhắn chưa đọc",
          help: "Luồng đang chờ bạn",
        },
        pendingInvites: {
          label: "Lời mời đang chờ",
          help: "Thay đổi quyền cần theo dõi",
        },
      },
      controls: {
        title: "Điều khiển hàng đợi",
        description: "Điều chỉnh bộ lọc, tìm bệnh nhân và làm mới danh sách.",
        searchPlaceholder: "Tìm bệnh nhân",
        searchAriaLabel: "Tìm bệnh nhân",
        searchButton: "Tìm kiếm",
        sortAriaLabel: "Sắp xếp hàng đợi",
        sortPlaceholder: "Sắp xếp hàng đợi",
        sortOptions: {
          attention: "Mặc định",
          severity: "Mức độ nghiêm trọng cao nhất",
          unread: "Nhiều mục chưa đọc nhất",
          name: "Tên A–Z",
        },
        refresh: "Làm mới hàng đợi",
        refreshing: "Đang làm mới…",
        configureAlerts: "Cấu hình cảnh báo",
      },
      filters: {
        labels: {
          all: "Tất cả",
          unread: "Chưa đọc",
          high: "Ưu tiên cao",
          "pending-invite": "Lời mời đang chờ",
        },
        descriptions: {
          all: "Mọi bệnh nhân hiện có tín hiệu cần chú ý.",
          unread: "Bệnh nhân có tin nhắn hỗ trợ chưa đọc.",
          high: "Chỉ hiển thị cảnh báo mức cao/nghiêm trọng.",
          "pending-invite":
            "Lời mời chưa được chấp nhận hoặc thay đổi quyền cần theo dõi.",
        },
      },
      empty: {
        title: "Không có bệnh nhân nào cần chú ý",
        description:
          "Khi có tin nhắn, công việc hoặc tài liệu mới, chúng sẽ tự động xuất hiện ở đây.",
      },
      pagination: {
        template: "Trang {page} / {totalPages} · {total} {unit}",
        unitSingular: "bệnh nhân",
        unitPlural: "bệnh nhân",
        previous: "Trước",
        next: "Sau",
      },
      patientCard: {
        needsAttention: "Cần chú ý",
        counts: {
          messages: "Tin nhắn",
          tasks: "Công việc",
          documents: "Tài liệu",
        },
        openWorkspace: "Mở không gian làm việc",
        openWorkspaceAria: "Mở không gian làm việc cho {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Tin nhắn chưa đọc",
          singular: "1 tin nhắn chưa đọc",
          pluralTemplate: "{count} tin nhắn chưa đọc",
        },
        overdue_todo: {
          label: "Công việc quá hạn",
          singular: "1 công việc quá hạn",
          pluralTemplate: "{count} công việc quá hạn",
        },
        due_soon_todo: {
          label: "Công việc sắp đến hạn",
          singular: "1 công việc sắp đến hạn",
          pluralTemplate: "{count} công việc sắp đến hạn",
        },
        new_document: {
          label: "Tài liệu mới",
          singular: "1 tài liệu mới",
          pluralTemplate: "{count} tài liệu mới",
        },
        manual_review: {
          label: "Xem xét thủ công",
        },
        pending_invite: {
          label: "Lời mời đang chờ",
        },
        guideline_alert: {
          label: "Cảnh báo diễn giải hướng dẫn",
        },
        compliance_audit: {
          label: "Kiểm tra tuân thủ",
        },
      },
      attentionReasons: {
        unread_message: "Tin nhắn chưa đọc",
        overdue_todo: "Công việc quá hạn",
        due_soon_todo: "Công việc sắp đến hạn",
        new_document: "Tài liệu mới",
        manual_review: "Xem xét thủ công",
        pending_invite: "Lời mời đang chờ",
        guideline_alert: "Cảnh báo diễn giải hướng dẫn",
        compliance_audit: "Kiểm tra tuân thủ",
      },
      attentionReasonDescriptions: {
        unread_message:
          "Một bệnh nhân hoặc người hỗ trợ đã gửi tin nhắn mới chưa được xác nhận.",
        overdue_todo: "Một nhiệm vụ hỗ trợ cho bệnh nhân này đã quá hạn.",
        due_soon_todo: "Một nhiệm vụ sắp đến hạn trong vòng 48 giờ.",
        new_document:
          "Một tài liệu vừa được tải lên cần được xem xét hoặc phê duyệt trích xuất.",
        manual_review:
          "Quản trị viên hoặc quy trình tự động đã gắn cờ bệnh nhân này để xem xét thủ công.",
        pending_invite: "Lời mời chưa được chấp nhận và sắp hết hạn.",
        guideline_alert:
          "Các phát hiện từ hướng dẫn hoặc ý kiến thứ hai cần được chú ý.",
        compliance_audit:
          "Bộ phận tuân thủ hoặc bảo mật đã gắn cờ hoạt động bất thường cần điều tra.",
      },
    },
    layout: {
      metaTitle: "Không gian bệnh nhân",
      backToPatients: "Quay lại danh sách bệnh nhân",
      overviewDescription: "Tổng quan và trung tâm phối hợp cho bệnh nhân này.",
      fallbackPatientName: "Bệnh nhân",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Tên ưu tiên",
      preferredNameFallback: "Chưa thiết lập",
      signedInAsLabel: "Đang đăng nhập với",
      signedInAsFallback: "Đội hỗ trợ",
      primaryDiagnosisLabel: "Chẩn đoán chính",
      primaryDiagnosisFallback: "Không được ghi lại",
      contextPrompt: "Cần thêm ngữ cảnh?",
      manageSupportTeam: "Quản lý nhóm người chăm sóc",
      categories: {
        overview: "Tổng quan",
        care: "Điều phối chăm sóc",
        clinical: "Phân tích lâm sàng",
        aiTools: "Trí tuệ AI",
        settings: "Cài đặt",
        navigation: "Menu không gian làm việc",
        patientWorkspace: "Không gian làm việc của bệnh nhân",
      },
      shortcuts: {
        title: "Phím tắt không gian làm việc",
        description: "Đi nhanh tới các tab và công cụ thường dùng.",
      },
      tabs: {
        summary: "Tóm tắt",
        documents: "Tài liệu",
        messages: "Tin nhắn",
        tasks: "Công việc",
        access: "Quyền truy cập",
        "research-contribution": "Đóng góp R&D",
        guidelines: "Diễn giải hướng dẫn",
        trials: "Thử nghiệm lâm sàng",
        biomarkers: "Chỉ số sinh học",
        timeline: "Dòng thời gian",
        assistant: "Trợ lý AI",
        "self-reports": "Tự báo cáo",
        "deep-search": "Tìm kiếm sâu",
        "second-opinion": "Ý kiến thứ hai",
        "molecular-tumor-board": "Giải thích Bệnh lý Phân tử",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Giải thích Bệnh lý Phân tử",
      cardDescription: "Xem lại các giải thích bệnh lý phân tử của bệnh nhân.",
      viewOnlyTitle: "Quyền truy cập chỉ xem",
      viewOnlyDescription:
        "Bạn có quyền truy cập chỉ đọc vào các giải thích bệnh lý phân tử của bệnh nhân này. Bạn không thể tạo hoặc làm mới các báo cáo.",
      sourcesTitle: "Báo cáo bắt buộc",
      sourcesDescription:
        "Các báo cáo này phải có sẵn (và được trích xuất) trước khi có thể tạo bản giải thích.",
      historyTitle: "Lịch sử",
      historyDescription: "Các giải thích bệnh lý phân tử trước đó.",
      empty: "Chưa có bản giải thích bệnh lý phân tử nào.",
      reportTitle: "Báo cáo",
      reportDescription:
        "Xem trạng thái và bản giải thích được tạo từ phân tích bệnh lý phân tử mới nhất.",
    },
    assistant: {
      bannerTitle: "Hội thoại Trợ lý AI (Chỉ đọc)",
      bannerDescription:
        "Bạn đang xem lịch sử hội thoại trợ lý của bệnh nhân. Nhóm người chăm sóc không thể gửi thay bệnh nhân.",
      cardTitle: "Trợ lý AI",
      cardDescription: "Xem hội thoại của bệnh nhân với trợ lý AI.",
      empty: "Bệnh nhân chưa bắt đầu hội thoại với trợ lý.",
      sidebarTitle: "Hội thoại",
      threadFallbackTitle: "Hội thoại chưa có tiêu đề",
      startedTemplate: "Bắt đầu {distance}",
      selectThread: "Chọn hội thoại để xem tin nhắn",
      noMessages: "Chưa có tin nhắn trong hội thoại này.",
      readOnlyNote:
        "Chế độ chỉ đọc. Nhóm người chăm sóc không thể gửi tin nhắn trong luồng này.",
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
        sending: "Đang gửi",
        delivered: "Đã gửi",
      },
      errors: {
        "patient-id-required": "Cần có ID bệnh nhân.",
        "invalid-request": "Yêu cầu không hợp lệ",
        "content-required": "Tin nhắn không được để trống",
        "send-failed": "Gửi tin nhắn thất bại",
        "invalid-action": "Hành động không hợp lệ",
        "manage-required": "Không đủ quyền. Cần quyền quản lý.",
      },
      selectThreadPrompt: "Chọn hội thoại để xem tin nhắn",
      quickRepliesLabel: "Trả lời nhanh:",
      quickRepliesPlaceholder: "Chọn mẫu",
      textareaPlaceholder: "Nhập tin nhắn…",
      send: "Gửi",
      sending: "Đang gửi…",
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
      statusAriaTemplate: "Tin nhắn {status}",
    },
    guidelines: {
      generatedTemplate: "Đã tạo {time}",
      unknownTime: "không rõ",
      viewOnlyTitle: "Chỉ xem",
      viewOnlyDescription:
        "Bạn chỉ có quyền xem hướng dẫn của bệnh nhân này. Bạn không thể chạy phân tích mới hoặc chọn hướng dẫn.",
      cardTitle: "Phân tích hướng dẫn NCCN",
      cardDescription:
        "Xem phân tích hướng dẫn dựa trên hướng dẫn thực hành lâm sàng NCCN.",
      languageToggle: {
        legend: "Ngôn ngữ hiển thị",
        modes: {
          patient: "Ngôn ngữ bệnh nhân",
          my: "Ngôn ngữ của tôi",
        },
        translating: "Đang dịch…",
        errors: {
          translationFailed: "Không thể dịch báo cáo. Vui lòng thử lại.",
        },
      },
      noReport: "Không có dữ liệu báo cáo tổng hợp.",
      caregiverReport: {
        summaryTitle: "Tóm tắt hỗ trợ người chăm sóc",
        readinessTemplate: "Mức sẵn sàng {score}%",
        tumorGuidelineTitle: "Phân tích hướng dẫn ung bướu NCCN",
        tumorGuidelineDescription:
          "Xem chẩn đoán, giai đoạn, dấu ấn sinh học, các hướng điều trị và dòng thời gian để việc hỗ trợ chăm sóc luôn gắn với kế hoạch ung bướu.",
        clarifyTitle: "Làm rõ trước khi việc chăm sóc khó hơn",
        clarifyWithCareTeam: "Làm rõ với nhóm chăm sóc",
        watchlistTitle: "Danh sách theo dõi và leo thang xử trí",
        watchNow: "Theo dõi ngay",
        trackOverTime: "Theo dõi theo thời gian",
        longerTermConcern: "Mối lo dài hạn hơn",
        watchlistEmpty:
          "Chưa tạo danh sách theo dõi cụ thể. Hãy xem lại kế hoạch chăm sóc với nhóm ung bướu trước khi cho rằng không có nhu cầu theo dõi.",
        careCadenceTitle: "Nhịp chăm sóc và dòng thời gian điều trị",
        cadenceEmpty:
          "Chưa tạo nhịp chăm sóc. Hãy hỏi nhóm chăm sóc cần theo dõi gì trước các lần khám, sau điều trị và khi triệu chứng thay đổi.",
        coordinationTitle: "Kế hoạch chuẩn bị và điều phối",
        coordinationEmpty:
          "Chưa tạo bước chuẩn bị nào. Hãy hỏi nhóm ung bướu cần sắp xếp gì trước lần khám hoặc điều trị tiếp theo.",
        tasks: "Việc cần làm",
        cautions: "Lưu ý thận trọng",
        whyItMatters: "Vì sao quan trọng",
        preparationSteps: "Các bước chuẩn bị",
        questionsTitle: "Câu hỏi cho nhóm chăm sóc",
        supportTitle: "Hỗ trợ người chăm sóc",
        nutritionTitle: "Dinh dưỡng và sự thoải mái",
        supportActions: "Hành động hỗ trợ",
        stressTitle: "Căng thẳng và hỗ trợ dự phòng",
      },
      toasts: {
        analysisStarted: "Đã bắt đầu phân tích hướng dẫn.",
      },
      emptyState: {
        noGuidelineSelected: "Chưa chọn hướng dẫn nào.",
        selectGuidelineButton: "Chọn hướng dẫn",
        noAnalysisYet: "Chưa có phân tích nào cho hướng dẫn này.",
        runAnalysisButton: "Chạy phân tích",
      },
      selectorDialog: {
        title: "Chọn hướng dẫn",
        description: "Chọn một hướng dẫn để chạy phân tích.",
      },
    },
    timeline: {
      cardTitle: "Dòng thời gian sức khỏe bệnh nhân",
      cardDescription: "Xem các sự kiện sức khỏe và cột mốc theo thời gian.",
      viewOnly: {
        title: "Chỉ xem",
        description:
          "Bạn chỉ có quyền xem dòng thời gian. Bạn không thể thêm hoặc chỉnh sửa sự kiện.",
      },
      filters: {
        eventTypeLabel: "Loại sự kiện",
        viewLabel: "Chế độ xem",
      },
      empty: "Không tìm thấy sự kiện dòng thời gian cho bệnh nhân này.",
      mockEvents: {
        initialConsultation: {
          title: "Khám ban đầu",
          description:
            "Buổi hẹn đầu tiên để trao đổi về triệu chứng và tiền sử bệnh",
        },
        bloodWorkResults: {
          title: "Kết quả xét nghiệm máu",
          description: "Đã hoàn thành công thức máu và bảng chuyển hóa",
        },
        mriScan: {
          title: "Chụp MRI",
          description: "Thực hiện MRI để đánh giá tổn thương khớp",
        },
        treatmentPlanStarted: {
          title: "Bắt đầu kế hoạch điều trị",
          description: "Đã bắt đầu vật lý trị liệu và phác đồ dùng thuốc",
        },
        progressReview: {
          title: "Đánh giá tiến triển",
          description: "Tái khám hàng tháng để theo dõi tiến triển điều trị",
        },
        biomarkerUpdate: {
          title: "Cập nhật biomarker",
          description: "Các chỉ dấu viêm cho thấy cải thiện",
        },
        medicalDocumentUpload: {
          title: "Tải lên tài liệu y tế",
          description: "Đã tải lên báo cáo giới thiệu của bác sĩ chuyên khoa",
        },
        medicationInteractionAlert: {
          title: "Cảnh báo: tương tác thuốc",
          description: "Phát hiện tương tác tiềm ẩn giữa các thuốc đang dùng",
        },
        followUpAppointment: {
          title: "Lịch hẹn tái khám",
          description: "Đánh giá hàng quý với bác sĩ chăm sóc ban đầu",
        },
        newPrescription: {
          title: "Đơn thuốc mới",
          description: "Đơn thuốc đã được cập nhật",
        },
      },
    },
    biomarkers: {
      cardTitle: "Chỉ số sinh học của bệnh nhân",
      cardDescription:
        "Theo dõi kết quả xét nghiệm và các chỉ số sinh học theo thời gian.",
      viewOnlyTitle: "Chỉ xem",
      viewOnlyDescription:
        "Bạn chỉ có quyền xem chỉ số sinh học. Bạn không thể thêm bản ghi mới.",
      empty: "Không có dữ liệu chỉ số sinh học cho bệnh nhân này.",
      recentReadings: "Kết quả gần đây",
      trends: "Xu hướng",
      trendsPanel: {
        empty: "Chưa có xu hướng biomarker.",
        descriptionFallback: "Không có mô tả.",
      },
      metrics: {
        trackedSingular: "Chỉ số đang theo dõi",
        trackedPlural: "Chỉ số đang theo dõi",
        flaggedSingular: "Giá trị cần chú ý",
        flaggedPlural: "Giá trị cần chú ý",
      },
      table: {
        empty: "Không có dữ liệu.",
        headers: {
          biomarker: "Chỉ số",
          value: "Giá trị",
          referenceRange: "Khoảng tham chiếu",
          date: "Ngày",
          status: "Trạng thái",
        },
        status: {
          outOfRange: "Ngoài ngưỡng",
          normal: "Bình thường",
        },
        referenceRangeNa: "N/A",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Thêm báo cáo",
        title: "Thêm mục tự báo cáo",
        description: "Ghi lại một mục tự báo cáo mới cho bệnh nhân này.",
        fieldLabels: {
          category: "Danh mục",
          categoryPlaceholder: "Chọn danh mục",
          symptom: "Triệu chứng",
          symptomPlaceholder: "ví dụ: Đau đầu nhẹ",
          notes: "Ghi chú (tùy chọn)",
          notesPlaceholder: "Thông tin bổ sung",
          severity: "Mức độ",
          severityPlaceholder: "Chọn mức độ",
          recordedAt: "Ngày ghi nhận",
        },
        actions: {
          cancel: "Hủy",
          submit: "Thêm báo cáo",
          submitting: "Đang thêm…",
        },
      },
      toasts: {
        success: "Đã thêm mục tự báo cáo",
        error: "Không thể thêm tự báo cáo",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "Chỉ xem",
        description:
          "Bạn chỉ có quyền xem các tìm kiếm sâu của bệnh nhân này. Bạn không thể chạy tìm kiếm mới.",
      },
      cardTitle: "Tìm kiếm tài liệu chuyên sâu",
      cardDescription:
        "Tìm kiếm tài liệu y khoa để có thông tin phù hợp bệnh nhân.",
      actions: {
        newSearch: "Tìm kiếm mới",
      },
      history: {
        title: "Lịch sử tìm kiếm",
      },
      newSearch: {
        heading: "Bắt đầu tìm kiếm mới",
      },
      messages: {
        manageRequired: "Bạn cần quyền quản lý để chạy tìm kiếm mới.",
        empty: "Không có tìm kiếm nào. Hãy bắt đầu tìm kiếm mới.",
        selectFromHistory: "Chọn một tìm kiếm trong lịch sử để xem kết quả.",
      },
      toasts: {
        started: "Đã bắt đầu tìm kiếm sâu",
        failed: "Không thể bắt đầu tìm kiếm",
        permission: "Bạn cần quyền quản lý để chạy tìm kiếm",
      },
      errors: {
        "query-required": "Cần có truy vấn.",
        "start-failed": "Không thể bắt đầu tìm kiếm.",
      },
      failed: {
        title: "Tìm kiếm thất bại",
        description: "Tìm kiếm gặp lỗi. Vui lòng thử lại.",
      },
    },
    marketplace: {
      overview: {
        title: "Giám sát đóng góp dữ liệu",
        descriptionTemplate:
          "Xem xét lời mời chiến dịch, trạng thái đồng ý và lịch sử xuất cho {name}.",
        stats: {
          eligibleCampaigns: "Chiến dịch đủ điều kiện",
          eligibleHint: "Dựa trên bộ lọc nhóm",
          activeConsents: "Đồng ý đang hoạt động",
          activeHint: "Đã loại trừ chờ hoặc thu hồi",
          exportsRecorded: "Đã ghi nhận xuất",
          exportsHint: "Bao gồm đang xếp hàng và hoàn tất",
        },
      },
      matches: {
        title: "Khớp nhóm",
        description:
          "Tự động hóa Polaris làm mới các kết quả khớp hàng đêm. Sử dụng danh sách này để hướng dẫn cuộc trò chuyện với đội hỗ trợ trước khi bắt đầu xuất.",
        empty: "Chưa có kết quả khớp nhóm.",
        headers: {
          campaign: "Chiến dịch",
          reason: "Lý do",
          matched: "Đã khớp",
        },
        reasonFallback: "Đáp ứng bộ lọc nhóm",
      },
      campaigns: {
        title: "Lời mời chiến dịch",
        description:
          "Chuyển đổi đồng ý từ trang chủ bệnh nhân. Đội hỗ trợ có thể kích hoạt xuất làm mới bên dưới khi đồng ý đang hoạt động.",
        empty: "Chưa có chiến dịch nào được phát hành cho bệnh nhân này.",
        headers: {
          campaign: "Chiến dịch",
          organization: "Tổ chức",
          consent: "Đồng ý",
          reward: "Phần thưởng",
          updated: "Cập nhật",
          actions: "Hành động",
        },
        invitePending: "Lời mời đang tiến hành",
        independent: "Độc lập",
      },
      consentStatus: {
        pending: "Đang chờ",
        active: "Đang hiệu lực",
        revoked: "Đã thu hồi",
      },
      exports: {
        title: "Nhật ký xuất",
        description:
          "Theo dõi xuất ẩn danh và trạng thái thanh toán cho từng chiến dịch.",
        empty: "Chưa có xuất nào được tạo.",
        headers: {
          campaign: "Chiến dịch",
          exported: "Đã xuất",
          sections: "Phần",
          records: "Bản ghi",
          payment: "Thanh toán",
          reference: "Tham chiếu",
          download: "Tải xuống",
        },
        paymentStatus: {
          pending: "Đang chờ",
          processing: "Đang xử lý",
          paid: "Đã trả",
          failed: "Thất bại",
        },
        copyReference: "Sao chép tham chiếu thanh toán",
        copied: "Đã sao chép",
        download: "Tải xuống",
        expiresLabel: "Hết hạn {datetime}",
        linkExpired: "Liên kết hết hạn",
      },
      actions: {
        export: "Tạo xuất",
        exporting: "Đang xuất…",
      },
      toasts: {
        exportCreated: "Đã tạo xuất",
        exportQueued:
          "Công việc xuất đã xếp hàng. Theo dõi bên dưới để hoàn tất.",
        exportQueuedWithCount:
          "Đã xếp hàng {count} bản ghi để gửi. Theo dõi bên dưới để hoàn tất.",
        exportFailed: "Xuất dữ liệu thất bại",
        referenceCopied: "Đã sao chép tham chiếu",
        referenceCopyFailed: "Không thể sao chép tham chiếu",
        clipboardUnavailable: "Không thể truy cập bộ nhớ tạm",
      },
      common: {
        na: "N/A",
        notAvailable: "Không có sẵn",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Thiếu ngữ cảnh tài liệu.",
        permission: "Chỉ người chỉnh sửa mới có thể thực hiện thao tác này.",
        "note-required": "Ghi chú không được để trống.",
        "note-failed": "Không thể thêm ghi chú.",
        "invalid-action": "Thao tác nhanh không hợp lệ.",
        "status-failed": "Không thể cập nhật trạng thái tài liệu.",
        "job-required": "Cần có ID công việc.",
        "extraction-failed": "Không thể phê duyệt trích xuất.",
        "unsupported-action": "Hành động không được hỗ trợ.",
      },
      success: {
        "note-added": "Đã thêm ghi chú.",
        "status-ready": "Đã đánh dấu tài liệu sẵn sàng.",
        "status-flagged": "Đã gắn cờ theo dõi.",
        "extraction-approved": "Đã phê duyệt trích xuất AI.",
      },
    },
    documents: {
      title: "Thư viện tài liệu",
      empty:
        "Không có tài liệu. Hãy khuyến khích bệnh nhân tải lên hồ sơ y tế.",
      goToWorkspace: "Đi tới không gian tài liệu đầy đủ",
      untitled: "Tài liệu chưa có tiêu đề",
      header: {
        uploadedTemplate: "Tải lên {relative} · {type}",
      },
      metadata: {
        title: "Siêu dữ liệu",
        type: "Loại",
        source: "Nguồn",
        priority: "Ưu tiên",
        uploaded: "Đã tải lên",
        uncategorized: "Chưa phân loại",
      },
      loading: "Đang tải thông tin tài liệu…",
      summary: {
        title: "Tóm tắt AI",
        pending: "Đang chờ tóm tắt.",
        approve: "Phê duyệt trích xuất AI",
        approving: "Đang phê duyệt…",
        helper:
          "Xem lại và phê duyệt tóm tắt và điểm nổi bật do AI tạo trước khi hoàn tất.",
        approved: "Đã phê duyệt",
        reviewedTemplate: "Đã xem {relative} bởi {team}",
        reviewedByTeam: "đội hỗ trợ",
      },
      processing: {
        title: "Trạng thái xử lý",
        jobStatus: "Trạng thái công việc",
        stage: "Giai đoạn",
        queuedAt: "Vào hàng đợi",
        completedAt: "Hoàn tất",
        queued: "đang chờ",
        inProgress: "Đang xử lý",
        lastError: "Lỗi gần nhất: {error}",
      },
      notes: {
        title: "Ghi chú nội bộ",
        placeholder: "Thêm ghi chú nội bộ…",
        save: "Lưu ghi chú",
        empty: "Chưa có ghi chú.",
        authorTemplate: "Tác giả: {author}",
        supportAuthor: "đội hỗ trợ",
      },
      footer: {
        openDetails: "Mở chi tiết đầy đủ",
        markReady: "Đánh dấu sẵn sàng",
        flagFollowUp: "Gắn cờ theo dõi",
        readOnly:
          "Bạn có thể xem tài liệu, nhưng chỉ người chỉnh sửa mới có thể phê duyệt trích xuất AI hoặc cập nhật siêu dữ liệu.",
      },
      common: {
        notAvailable: "—",
      },
      mobileSummary: {
        text: "Thư viện hồ sơ y tế bảo mật của bạn. AI tự động trích xuất dữ liệu quan trọng và tóm tắt mỗi tài liệu tải lên.",
        nextStep: "Xem bản tóm tắt mới nhất",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "Chỉ xem",
        description:
          "Bạn chỉ có quyền xem ý kiến thứ hai của bệnh nhân này. Bạn không thể tạo báo cáo mới.",
      },
      cardTitle: "Ý kiến thứ hai AI",
      cardDescription:
        "Xem báo cáo ý kiến thứ hai do AI tạo dựa trên phân tích hướng dẫn của bệnh nhân.",
      languageToggle: {
        legend: "Ngôn ngữ hiển thị",
        modes: {
          patient: "Ngôn ngữ bệnh nhân",
          my: "Ngôn ngữ của tôi",
        },
        translating: "Đang dịch…",
        errors: {
          translationFailed: "Không thể dịch báo cáo. Vui lòng thử lại.",
        },
      },
      toasts: {
        started: "Đã bắt đầu tạo báo cáo ý kiến thứ hai",
        alreadyLatest: "Báo cáo mới nhất đã khớp với dữ liệu đầu vào hiện tại.",
        failed: "Không thể tạo báo cáo",
      },
      errors: {
        server_config: "Lỗi cấu hình máy chủ. Vui lòng thử lại.",
        unexpected_error: "Đã xảy ra lỗi không mong muốn.",
        unknown_intent: "Yêu cầu không xác định.",
        missing_guideline: "Cần có phân tích hướng dẫn.",
        missing_analysis_context: "Thiếu ngữ cảnh phân tích.",
      },
      messages: {
        noAnalyses:
          "Không tìm thấy phân tích hướng dẫn. Vui lòng chạy phân tích trước khi yêu cầu ý kiến thứ hai.",
        manageRequired:
          "Bạn cần quyền quản lý để tạo báo cáo ý kiến thứ hai mới.",
      },
      form: {
        analysisLabel: "Chọn phân tích hướng dẫn",
        notAvailable: "N/A",
        questionLabel: "Câu hỏi (tùy chọn)",
        questionPlaceholder: "Nhập câu hỏi cụ thể cho ý kiến thứ hai…",
      },
      actions: {
        generate: "Tạo ý kiến thứ hai",
      },
      report: {
        title: "Báo cáo ý kiến thứ hai",
        subtitleTemplate: "Dựa trên phân tích {guideline}",
        badge: "Đã tạo",
      },
    },
    access: {
      permission: {
        title: "Mức quyền của bạn",
        labels: {
          admin: "Quản trị viên",
          edit: "Có thể quản lý",
          view: "Chỉ xem",
          none: "Không có quyền trực tiếp",
        },
        status: {
          fullAccess: "Toàn quyền",
          waiting: "Đang chờ chấp nhận lời mời",
        },
        request: {
          title: "Cần quản lý tài liệu hoặc công việc?",
          description: "Yêu cầu nâng quyền để bệnh nhân phê duyệt.",
          buttons: {
            default: "Yêu cầu quyền quản lý",
            requesting: "Đang yêu cầu…",
            sent: "Đã gửi yêu cầu",
          },
          success:
            "Đã gửi yêu cầu. Bệnh nhân sẽ nhận được thông báo để xem xét.",
          errorFallback: "Không thể gửi yêu cầu.",
          errors: {
            "patient-id-required": "Cần có ID bệnh nhân.",
            "only-caregiver":
              "Chỉ thành viên nhóm người chăm sóc mới có thể yêu cầu quyền quản lý.",
            "relationship-not-found":
              "Không tìm thấy mối quan hệ người chăm sóc.",
            "caregiver-not-active":
              "Chỉ người chăm sóc đang hoạt động mới có thể yêu cầu quyền quản lý.",
            "already-has-manage-access": "Bạn đã có quyền quản lý.",
            "request-failed": "Không thể gửi yêu cầu.",
            "unsupported-action": "Hành động không được hỗ trợ.",
          },
        },
      },
      caregivers: {
        title: "Quyền truy cập của Nhóm người chăm sóc",
        empty:
          "Hiện tại không có thành viên nhóm người chăm sóc nào được kết nối với bệnh nhân này.",
        pendingName: "Thành viên hỗ trợ đang chờ xử lý",
        pendingEmail: "Đang chờ chấp nhận lời mời",
        acceptedAtTemplate: "Đã chấp nhận {relative}",
        invitedAtTemplate: "Đã mời {relative}",
      },
      audit: {
        title: "Hoạt động gần đây",
        timeframeLabel: "Khoảng thời gian",
        timeframePlaceholder: "Khoảng thời gian",
        filterLabel: "Bộ lọc",
        filterPlaceholder: "Tất cả hoạt động",
        timeframes: {
          all: "Tất cả",
          "24h": "24 giờ qua",
          "7d": "7 ngày qua",
          "30d": "30 ngày qua",
        },
        filters: {
          all: "Tất cả hoạt động",
        },
        empty: {
          none: "Chưa có hoạt động nào được ghi lại.",
          filtered: "Không có hoạt động nào khớp bộ lọc.",
        },
        actorFallback: "Hệ thống",
        resourceIdLabel: "ID tài nguyên: {id}",
        actions: {
          showMore: "Xem thêm",
          showLess: "Thu gọn",
        },
        resourceTypes: {
          patient_workspace: "Không gian làm việc của bệnh nhân",
          document: "Tài liệu",
          message: "Tin nhắn",
          message_thread: "Luồng tin nhắn",
          task: "Công việc",
          caregiver_access: "Quyền truy cập của người chăm sóc",
          audit_log: "Nhật ký kiểm toán",
          data_campaign: "Chiến dịch dữ liệu",
          credits: "Điểm",
        },
        roles: {
          admin: "Quản trị viên",
          patient: "Bệnh nhân",
          supportTeam: "Người chăm sóc",
          unknown: "Không xác định",
        },
      },
      relationshipStatus: {
        accepted: "Đang hoạt động",
        pending: "Đang chờ",
        revoked: "Đã thu hồi",
        unknown: "Không rõ",
      },
      relativeFallback: "gần đây",
    },
    summary: {
      overview: {
        label: "Tổng quan bệnh nhân",
        diagnosisLabel: "Chẩn đoán chính: {diagnosis}",
        buttons: {
          documents: "Tài liệu",
          tasks: "Công việc",
          messages: "Tin nhắn",
        },
      },
      clinicalSummary: {
        title: "Tóm tắt lâm sàng",
        regenerate: "Tạo lại",
        regeneratingToast: "Đang tạo lại tóm tắt lâm sàng…",
        generating: "Đang tạo…",
        failed: "Không thể tạo tóm tắt lâm sàng.",
        queueFailed: "Không thể đưa tác vụ tóm tắt lâm sàng vào hàng đợi.",
        regenerateFailed: "Không thể tạo lại tóm tắt lâm sàng.",
        empty: "Tóm tắt lâm sàng chưa khả dụng.",
        noSnapshot: "Không có ngữ cảnh snapshot của bệnh nhân.",
      },
      insights: {
        guideline: {
          title: "Nhận định từ hướng dẫn",
          empty: "Chưa có phân tích hướng dẫn cho bệnh nhân này.",
          cta: "Xem hướng dẫn",
        },
        secondOpinion: {
          title: "Ý kiến thứ hai",
          empty: "Chưa có báo cáo ý kiến thứ hai cho bệnh nhân này.",
          cta: "Xem báo cáo",
        },
      },
      documents: {
        title: "Tài liệu gần đây",
        empty: "Chưa có tài liệu nào được tải lên.",
        metaTemplate: "{status} • {relative}",
        viewAll: "Xem tất cả tài liệu",
      },
      tasks: {
        title: "Công việc đang mở",
        empty: "Không có công việc hỗ trợ nào đang mở.",
        dueTemplate: "Đến hạn {relative}",
        noDueDate: "Không có hạn",
        viewAll: "Xem tất cả công việc",
        openMessages: "Mở tin nhắn",
      },
      messages: {
        title: "Tin nhắn",
        unreadTemplate: "{count} tin nhắn chưa đọc đang chờ phản hồi.",
        unreadSuffixPlural: "",
        caughtUp: "Đã theo kịp—không có tin nhắn chưa đọc.",
        recentEmpty: "Chưa có hội thoại nào. Bắt đầu luồng từ tab Tin nhắn.",
        viewAll: "Xem tất cả tin nhắn",
      },
      insightCard: {
        updatedTemplate: "Cập nhật {relative}",
        noActivity: "Không có hoạt động",
      },
      relativeFallbacks: {
        unknown: "không rõ",
        recently: "gần đây",
      },
    },
    trials: {
      viewOnlyTitle: "Chỉ xem",
      viewOnlyDescription:
        "Bạn chỉ có quyền xem các thử nghiệm của bệnh nhân này. Bạn không thể chạy ghép cặp mới.",
      cardTitle: "Ghép cặp thử nghiệm lâm sàng",
      toasts: {
        started: "Đã bắt đầu ghép cặp",
        failed: "Không thể bắt đầu ghép cặp",
      },
      status: {
        running: "Đang ghép cặp",
        lastRun: "Lần chạy gần nhất",
        completedTemplate: "Hoàn tất {distance}",
        failed: "Lần chạy gần nhất thất bại",
        processing: "Đang xử lý thử nghiệm…",
      },
      matches: {
        none: "Chưa có thử nghiệm nào.",
        singular: "Đã lưu 1 thử nghiệm từ lần chạy gần nhất.",
        plural: "Đã lưu {count} thử nghiệm từ lần chạy gần nhất.",
      },
      assessment: {
        label: "Độ sâu đánh giá",
        optionTemplate: "{count} thử nghiệm hàng đầu{s}",
        description: "Chúng tôi sẽ đánh giá sâu {limit} thử nghiệm đầu tiên.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title:
            "Một người bạn đồng hành nhẹ nhàng hơn cho mỗi hành trình ung thư.",
          subtitle:
            "Polaris tập hợp hồ sơ của bạn, làm nổi bật điều cần chú ý và giúp đội ngũ hỗ trợ của bạn đồng bộ để quyết định trở nên vững vàng—không vội vã.",
          primaryCta: {
            label: "Đăng nhập",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Khám phá hành trình",
            to: "#journey",
          },
          reassurance:
            "Quyền truy cập do bệnh nhân kiểm soát • Quy trình liên kết nguồn • Khuyến khích bác sĩ xem xét",
        },
        promises: [
          {
            title: "Hiểu mọi tài liệu",
            body: "Các giải thích bằng ngôn ngữ dễ hiểu cùng bối cảnh lâm sàng biến ghi chú xuất viện, báo cáo bệnh lý và phiếu xét nghiệm thành những bước tiếp theo bạn có thể thực hiện.",
          },
          {
            title: "Đi trước cùng nhau",
            body: "Xem nhanh lịch hẹn, công việc và thay đổi biomarker—sau đó chia sẻ bản tóm tắt với những người đang hỗ trợ bạn.",
          },
          {
            title: "Hỏi với sự tự tin",
            body: "Trợ lý Polaris giải thích kết quả, soạn điểm cần trao đổi và ghi nhớ những gì nhóm của bạn đã thảo luận để bạn không phải bắt đầu lại từ đầu.",
          },
        ],
        journey: {
          heading: "Polaris đồng hành cùng bạn như thế nào",
          lead: "Từ lần tải lên đầu tiên đến mọi lần tái khám, chúng tôi giảm nhiễu để bạn có thể thở nhẹ hơn.",
          steps: [
            {
              stage: "01",
              title: "Thu thập & sắp xếp",
              description:
                "Tải lên PDF, bản scan hoặc ảnh từ email. Polaris giữ bản gốc an toàn và tự động xây dựng hồ sơ có cấu trúc.",
              helper:
                "Mang tất cả những gì bạn đã có—không cần nhập dữ liệu thủ công.",
            },
            {
              stage: "02",
              title: "Nhìn thấy điều quan trọng",
              description:
                "Chỉ số xét nghiệm chính, cột mốc điều trị và tóm tắt AI nằm cạnh nhau để bạn luôn nắm được cập nhật mới nhất.",
              helper:
                "Dòng thời gian, xu hướng biomarker và tài liệu được đồng bộ cho bạn và đội ngũ chăm sóc.",
            },
            {
              stage: "03",
              title: "Chuẩn bị cho buổi khám",
              description:
                "Tạo bản tóm tắt buổi khám với câu hỏi cần hỏi, thay đổi cần nhắc và hướng dẫn phù hợp NCCN để xem lại.",
              helper:
                "Tải xuống hoặc chia sẻ bản tóm tắt an toàn với bất kỳ ai tham gia buổi hẹn.",
            },
            {
              stage: "04",
              title: "Chia sẻ & quyết định cùng nhau",
              description:
                "Mời thành viên đội hỗ trợ vào không gian làm việc được kiểm soát hoặc đóng góp dữ liệu ẩn danh cho nghiên cứu theo điều kiện của bạn.",
              helper:
                "Bạn quyết định ai thấy gì—đồng ý chi tiết, có thể thu hồi và được ghi lại.",
            },
          ],
        },
        careNetwork: {
          heading: "Hỗ trợ cho cả đội của bạn",
          lead: "Ung thư không chỉ xảy ra với một người. Polaris giúp mọi người đồng bộ mà không tạo thêm việc cho bạn.",
          points: [
            {
              title: "Bản tóm tắt chia sẻ",
              body: "Gửi tóm tắt phù hợp cho gia đình hoặc bạn bè để họ đến với thông tin đầy đủ và sẵn sàng giúp đỡ.",
            },
            {
              title: "Ghi chú riêng tư",
              body: "Ghi lại cảm giác, thêm câu hỏi hoặc lưu lời dặn của bác sĩ—đội hỗ trợ chỉ thấy những gì bạn chia sẻ.",
            },
            {
              title: "Rõ ràng khi khẩn cấp",
              body: "In hoặc xuất bản tổng quan điều trị một trang cho lần khám khẩn hoặc bác sĩ chuyên khoa mới.",
            },
          ],
          note: "Chuyển giữa chế độ bệnh nhân và đội hỗ trợ bất cứ lúc nào. Polaris điều chỉnh ngôn ngữ, gợi ý và cảnh báo theo vai trò bạn đang dùng.",
        },
        metrics: [
          { label: "Số phút tiết kiệm trước buổi hẹn", value: "36" },
          {
            label: "Tài liệu được chuyển sang ngôn ngữ dễ hiểu",
            value: "1,200+",
          },
          {
            label:
              "Thành viên đội hỗ trợ được mời vào không gian làm việc Polaris",
            value: "900+",
          },
        ],
        trust: {
          heading: "Được xây dựng để xứng đáng với niềm tin của bạn",
          lead: "Chúng tôi kết hợp AI hiện đại với các biện pháp bảo vệ lâm sàng để bạn luôn biết thông tin chuyên sâu đến từ đâu.",
          badges: [
            {
              label: "Dữ liệu vẫn là của bạn",
              body: "Lưu trữ do bệnh nhân sở hữu với kiểm soát đồng ý rõ ràng, mã hóa khi lưu trữ và khi truyền tải.",
            },
            {
              label: "AI có thể giải thích",
              body: "Mỗi khuyến nghị đều trích dẫn tài liệu nguồn, hướng dẫn NCCN hoặc tiêu chí thử nghiệm liên quan.",
            },
            {
              label: "Đồng bộ với chuyên gia",
              body: "Phát triển cùng chuyên gia ung bướu và phù hợp tiêu chuẩn NCCN để cuộc trao đổi luôn dựa trên bằng chứng.",
            },
          ],
        },
        dataTransparency: {
          heading: "Dữ liệu của bạn, dưới sự kiểm soát của bạn",
          description:
            "Chúng tôi thiết kế Polaris để bạn thấy rõ cách thông tin của mình được dùng và có thể đổi ý bất cứ lúc nào.",
          points: [
            {
              title: "Bảng điều khiển đồng ý",
              body: "Xem mọi yêu cầu nghiên cứu, thu hồi quyền truy cập ngay lập tức và theo dõi trạng thái thanh toán theo thời gian thực.",
            },
            {
              title: "Lịch sử sẵn sàng kiểm toán",
              body: "Mọi lượt tải tài liệu, chạy AI và chia sẻ với đội hỗ trợ đều được ghi lại để bạn có thể xem lại hoặc xuất ra sau.",
            },
            {
              title: "Chi phí AI minh bạch",
              body: "Chúng tôi hiển thị mức dùng token và chi tiết xử lý để bạn hiểu tự động hóa giúp gì và tốn bao nhiêu.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris đã biến một thư mục đầy tệp thành một câu chuyện rõ ràng về quá trình điều trị của tôi. Tôi và em gái cuối cùng cũng cảm thấy sẵn sàng mỗi lần bước vào buổi khám.",
          attribution:
            "Maya & Lina, cùng đồng hành với ung thư vú giai đoạn II",
        },
        outro: {
          heading: "Sẵn sàng cảm thấy bình tĩnh hơn về những gì sắp tới?",
          body: "Tạo không gian làm việc an toàn, mời những người hỗ trợ bạn và để Polaris lo phần sắp xếp.",
          primaryCta: {
            label: "Tạo tài khoản",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "Đăng nhập",
            to: "/auth/sign-in",
          },
          note: "Không cần thanh toán. Mang những hồ sơ bạn đã có—chúng tôi sẽ bắt đầu từ đó.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Tổng quan Polaris hôm nay",
        todaysBriefLead:
          "Đây là cập nhật mới nhất về giấy tờ, lịch hẹn và tín hiệu sức khỏe của bạn. Lấy những gì bạn cần và quay lại bất cứ lúc nào.",
        assistantTagline:
          "Trợ lý Polaris có thể tóm tắt tài liệu, giải thích thay đổi xét nghiệm và soạn điểm cần trao đổi cho buổi khám tiếp theo.",
        metricLabels: {
          pendingDocuments: "Mục đang chờ xem xét",
          upcomingEvents: "Lịch hẹn đã lên",
          assistantStatus: "Trạng thái phân tích hướng dẫn",
          totalDocuments: "Tài liệu đã sắp xếp",
          careTeam: "Người trong vòng hỗ trợ của bạn",
          biomarkers: "Tín hiệu sức khỏe được theo dõi",
          assistantResponses: "Câu trả lời AI tuần này",
        },
        aiSummaryCallToActions: [
          "Xem lại tài liệu gần đây",
          "Kiểm tra tín hiệu sức khỏe",
          "Ghi lại cảm giác của bạn",
        ],
        encouragement:
          "Tiến bộ không phải lúc nào cũng thẳng. Polaris giúp mọi thứ ngăn nắp để bạn có thể tập trung nghỉ ngơi khi cần.",
      },
      reminderContent: {
        title: "Nhẹ nhàng bám sát nhịp",
        description:
          "Chọn nhịp và kênh phù hợp—tóm tắt email, nhắc SMS, hoặc check-in trong ứng dụng.",
        cadenceLabels: {
          daily: "Check-in hằng ngày",
          weekly: "Tóm tắt hằng tuần",
          monthly: "Tổng quan hằng tháng",
        },
        channelDescriptions: {
          email:
            "Nhắc qua email gom tài liệu mới, lịch hẹn sắp tới và điểm nổi bật xét nghiệm.",
          sms: "Nhắc SMS đến nhẹ nhàng khi bạn rời máy tính.",
          push: "Thông báo push hiển thị khi bạn đăng nhập trên web.",
        },
        previewHeading: "Mẫu nhắc",
        previewBody:
          "Chào buổi sáng! Có một kết quả xét nghiệm mới sẵn sàng để xem. Ngày mai 14:30: tái khám ung bướu tại North Clinic. Chạm để mở tài liệu của bạn trong Polaris.",
      },
    },
  },
  dashboard: {
    molecularTumorBoard: {
      breadcrumb: "Hiểu báo cáo gen",
      pageTitle: "Hiểu báo cáo gen",
      mobileSummary: {
        text: "Nhận bản tóm tắt rõ ràng hơn về các báo cáo bệnh lý và di truyền học để giúp bạn chuẩn bị cho lần thăm khám tiếp theo.",
        nextStep: "Tạo báo cáo",
      },
      title: "Hiểu báo cáo gen",
      description:
        "Nhận bản tóm tắt rõ ràng hơn về báo cáo giải phẫu bệnh và báo cáo gen của bạn. Dùng khi bạn đang xem kết quả hoặc chuẩn bị câu hỏi cho nhóm chăm sóc của bạn.",
      printHeader: {
        title: "Báo cáo Hội đồng U bướu Phân tử Polaris",
        subtitle:
          "Diễn giải ung thư học chính xác dựa trên giải phẫu bệnh và báo cáo gen",
      },
      actions: {
        generate: "Tạo báo cáo",
        refresh: "Làm mới trạng thái",
        openDocuments: "Mở tài liệu",
        recheckSources: "Kiểm tra lại báo cáo",
        creditCost: "Sử dụng {credits} tín dụng cho mỗi báo cáo.",
        copy: "Sao chép báo cáo",
        retry: "Thử lại việc tạo",
        print: "In báo cáo",
      },
      requirements: {
        pathology: "Báo cáo giải phẫu bệnh",
        genomics: "Báo cáo di truyền / đột biến",
        found: "Đã tìm thấy",
        missing: "Thiếu",
        updatedLabel: "Đã cập nhật",
        missingPathology:
          "Tải lên báo cáo giải phẫu bệnh (hoặc gắn nhãn loại tài liệu là “pathology”).",
        missingGenomics:
          "Tải lên báo cáo gen/đột biến (hoặc gắn nhãn loại tài liệu là “genomic”, “mutation” hoặc “NGS”).",
        hint: "Mẹo: nếu báo cáo đã tải lên nhưng không được nhận diện, hãy mở chi tiết tài liệu (Tài liệu → Thao tác → Xem chi tiết) rồi cập nhật tiêu đề hoặc loại tài liệu để bao gồm “pathology” và “genomic”.",
      },
      sections: {
        executive: "Tóm tắt lâm sàng điều hành",
        variants: "Phân tích biến thể & Ý nghĩa sinh học",
        pathway: "Phân tích con đường",
        therapeutic: "Tác động điều trị",
        immunotherapy: "Đánh giá liệu pháp miễn dịch",
        cellTherapy: "Đánh giá liệu pháp tế bào",
        hereditary: "Nguy cơ ung thư di truyền",
        references: "Tài liệu tham khảo",
        patientBottomLine: "Kết luận dễ hiểu cho bệnh nhân",
        caseFacts: "Những gì chúng tôi đọc trong báo cáo của bạn (chỉ sự thật)",
        keyTakeaways: "Điểm chính (điều quan trọng nhất lúc này)",
        variantInterpretation: "Diễn giải từng biến thể (theo từng thay đổi)",
        trials: "Thử nghiệm lâm sàng",
        nextSteps: "Bước tiếp theo gợi ý + câu hỏi cho nhóm chăm sóc",
        uncertainty: "Thiếu dữ liệu / chưa chắc chắn",
      },
      sectionsShort: {
        executive: "Tóm tắt",
        variants: "Biến thể",
        pathway: "Con đường",
        therapeutic: "Điều trị",
        immunotherapy: "Miễn dịch",
        cellTherapy: "Tế bào",
        hereditary: "Di truyền",
        references: "Tham khảo",
        patientBottomLine: "Kết luận",
        caseFacts: "Sự thật",
        keyTakeaways: "Điểm chính",
        variantInterpretation: "Chi tiết biến thể",
        trials: "Thử nghiệm",
        nextSteps: "Bước tiếp",
        uncertainty: "Chưa chắc",
      },
      patientOverview: {
        backToOverview: "Quay lại tổng quan",
        disclaimerTitle: "Quan trọng",
        disclaimerDescription:
          "Báo cáo này chỉ mang tính tham khảo và có thể không đầy đủ. Vui lòng xác nhận chi tiết trong các báo cáo gốc và thảo luận với đội ngũ chăm sóc của bạn.",
        summaryTitle: "Nói đơn giản",
        summaryDescription:
          "Tóm tắt ngắn dựa trên báo cáo giải phẫu bệnh và báo cáo gen của bạn.",
        summaryEmpty:
          "Chúng tôi không tìm thấy phần tóm tắt ngắn trong báo cáo này. Hãy mở báo cáo đầy đủ để xem chi tiết.",
        factsTitle: "Những gì chúng tôi đọc trong báo cáo của bạn",
        factsDescription:
          "Các phát hiện được trích trực tiếp từ văn bản giải phẫu bệnh/báo cáo gen bạn tải lên.",
        factsEmpty:
          "Không tìm thấy phần chỉ sự thật. Hãy mở báo cáo đầy đủ để xem chi tiết.",
        keyTakeawaysTitle: "Điều quan trọng nhất lúc này",
        keyTakeawaysDescription:
          "Những phát hiện có tác động lớn để trao đổi trong lần khám ung bướu tiếp theo.",
        keyTakeawaysEmpty:
          "Không tìm thấy phần điểm chính. Hãy mở báo cáo đầy đủ để xem chi tiết.",
        variantsTitle: "Các thay đổi gen chính được đề cập",
        variantsDescription:
          "Nếu có gì không đúng, hãy dựa vào báo cáo gen gốc (OCR có thể có lỗi).",
        variantsEmpty:
          "Mở báo cáo đầy đủ để xem phân tích gen/biến thể đầy đủ.",
        openVariantDetails: "Mở chi tiết gen/biến thể",
        nextStepsTitle: "Nên làm gì tiếp theo",
        nextStepsDescription:
          "Một vài gợi ý giúp bạn sử dụng báo cáo này an toàn.",
        nextSteps: [
          "Mang báo cáo này đến lần khám tiếp theo (hoặc chia sẻ với vòng hỗ trợ của bạn).",
          "Hỏi những thay đổi gen nào quan trọng nhất hiện tại và liệu có thay đổi nào chưa chắc chắn không.",
          "Hỏi về liệu pháp nhắm trúng đích, miễn dịch trị liệu và các thử nghiệm lâm sàng có thể phù hợp với tình huống của bạn.",
          "Hỏi liệu tư vấn di truyền có được khuyến nghị cho bạn hoặc gia đình bạn không.",
        ],
        uncertaintyTitle: "Điều chưa chắc hoặc còn thiếu",
        uncertaintyDescription:
          "Khoảng trống dữ liệu hoặc điểm mơ hồ có thể làm thay đổi diễn giải.",
        uncertaintyEmpty:
          "Không tìm thấy phần chưa chắc rõ ràng. Hãy mở báo cáo đầy đủ để xem chi tiết.",
        openReferences: "Xem tài liệu tham khảo",
        openClinicalDetails: "Xem báo cáo đầy đủ",
        questionsTitle: "Câu hỏi nên hỏi",
        questionsDescription:
          "Dùng những câu hỏi này để dẫn dắt cuộc thảo luận với đội ngũ của bạn.",
        questions: [
          "Những phát hiện nào quan trọng nhất đối với các quyết định điều trị của tôi?",
          "Có kết quả nào chưa chắc chắn hoặc thiếu dựa trên các báo cáo của tôi không?",
          "Có phát hiện nào gợi ý liệu pháp nhắm trúng đích hoặc thử nghiệm mà tôi nên hỏi không?",
          "Miễn dịch trị liệu có khả năng giúp trong trường hợp của tôi không, và vì sao?",
          "Tôi có nên cân nhắc tư vấn di truyền về nguy cơ ung thư di truyền không?",
        ],
      },
      history: {
        title: "Lịch sử",
        description: "Mở lại các diễn giải bệnh lý phân tử trước đây.",
        empty: "Chưa có diễn giải bệnh lý phân tử.",
        runLabel: "Lần chạy",
        reportReadyLabel: "Báo cáo sẵn sàng",
        runNumberTemplate: "Lần chạy #{id}",
      },
      viewer: {
        title: "Báo cáo",
        description: "Làm mới để lấy trạng thái phân tích phân tử mới nhất.",
        documentsLabel: "tài liệu",
        empty: "Chọn một lần chạy để xem trạng thái và kết quả.",
        emptyDescription:
          "Chọn một lần chạy trong lịch sử hoặc bắt đầu phân tích mới để xem kết quả tại đây.",
        runCreated: "Tạo lúc",
        deepResearchAgent: "Hội đồng u bướu phân tử AI",
        processingHint:
          "Phân tích phân tử đang chạy. Làm mới sau một lúc để nhận báo cáo.",
        queuedHint: "Đang xếp hàng. Làm mới sớm để xem tiến độ.",
        failedHint:
          "Nhiệm vụ phân tích thất bại. Bạn có thể chạy lại sau khi kiểm tra báo cáo.",
        emptyReportHint: "Chưa có báo cáo. Làm mới để kiểm tra hoàn tất.",
        references: {
          openSource: "Mở nguồn",
          empty:
            "Không thể tự động phân tích tài liệu tham khảo đánh số. Markdown tham khảo thô được hiển thị bên dưới.",
        },
      },
      status: {
        queued: "Đang xếp hàng",
        processing: "Đang nghiên cứu",
        completed: "Hoàn thành",
        failed: "Thất bại",
      },
      errors: {
        unknown_intent: "Hành động không xác định.",
        missing_sources:
          "Vui lòng tải cả báo cáo giải phẫu bệnh và báo cáo gen/đột biến.",
        task_id_required: "Cần ID tác vụ.",
        payment_required: "Thêm tín dụng để tạo báo cáo.",
        unknown_error: "Đã xảy ra lỗi không xác định.",
      },
      toasts: {
        started: "Đã bắt đầu hỗ trợ hiểu báo cáo gen.",
        refreshed: "Đã làm mới trạng thái.",
        alreadyLatest: "Báo cáo mới nhất đã khớp với dữ liệu đầu vào hiện tại.",
        failed: "Đã xảy ra lỗi. Vui lòng thử lại.",
        paymentRequired:
          "Thêm tín dụng để tạo báo cáo. Phân tích này sử dụng {credits} tín dụng.",
        copied: "Đã sao chép báo cáo vào bộ nhớ tạm.",
      },
    },
    title: "Trang chủ",
    uploadDocument: "Tải lên hồ sơ",
    reviewTimeline: "Xem dòng thời gian",
    inviteSupportTeam: "Mời ai đó",
    getSecondOpinion: "Ý kiến thứ hai",
    greeting: "Xin chào, {preferredName}!",
    greetingFallback: "Chào bạn!",
    header: {
      assistant: {
        ready: "Trợ lý sẵn sàng",
        inactive: "Trợ lý chưa hoạt động",
        lastSessionTemplate: "Phiên gần nhất {timestamp}",
        promptsTemplate: "Câu hỏi {count}",
        repliesTemplate: "Trả lời {count}",
        promptsThisWeekLabel: "Câu hỏi tuần này",
      },
      careCircle: {
        label: "Vòng chăm sóc",
        membersSingular: "{count} người trong vòng chăm sóc",
        membersPlural: "{count} người trong vòng chăm sóc",
      },
      quickActions: "Thao tác nhanh",
    },
    sidebar: {
      patientHub: "Trung tâm bệnh nhân",
      carePlanVersionTemplate: "Kế hoạch chăm sóc v{version}",
      items: {
        overview: "Trang chủ",
        supportTeam: "Vòng chăm sóc",
        documents: "Hồ sơ của tôi",
        selfReports: "Ghi chú triệu chứng",
        todos: "Việc cần làm",
        messages: "Tin nhắn",
        timeline: "Dòng thời gian",
        biomarkers: "Kết quả xét nghiệm",
        guidelines: "Hướng dẫn chăm sóc",
        deepSearch: "Nghiên cứu",
        molecularTumorBoard: "Hiểu báo cáo gen",
        trials: "Thử nghiệm lâm sàng",
        assistant: "Trợ lý",
        marketplace: "Đóng góp nghiên cứu",
        explore: "Khám phá",
      },
    },
    bottomNav: {
      ariaLabel: "Điều hướng dưới cùng di động",
      items: {
        home: "Trang chủ",
        assistant: "Trợ lý",
        documents: "Hồ sơ",
        todos: "Việc",
        timeline: "Dòng thời gian",
        explore: "Khám phá",
        messages: "Tin nhắn",
        patients: "Bệnh nhân",
        more: "Thêm",
      },
    },
    explore: {
      breadcrumb: "Khám phá",
      pageTitle: "Khám phá công cụ",
      pageDescription:
        "Các công cụ bổ sung khi bạn sẵn sàng xem nhiều chi tiết hơn.",
      openTool: "Mở",
      runAll: {
        title: "Chạy tất cả phân tích",
        description:
          "Bắt đầu hướng dẫn, ý kiến thứ hai, thử nghiệm lâm sàng và phân tích phân tử cùng lúc.",
        button: "Chạy tất cả",
        running: "Đang bắt đầu...",
        earlierSnapshot:
          "Các kết quả này sử dụng bản chụp hồ sơ bệnh nhân trước đó. Hãy bắt đầu phân tích mới để bao gồm các hồ sơ mới hơn.",
        toasts: {
          started: "Đã bắt đầu tất cả các phân tích.",
          partialFailureTemplate:
            "Đã bắt đầu với một số lỗi. Không thể bắt đầu: {tools}.",
          allFailedTemplate:
            "Không thể bắt đầu phân tích. Lỗi khởi động: {tools}.",
          noRecommendations:
            "Chưa có khuyến nghị hướng dẫn nào sẵn sàng. Vui lòng thử lại sau.",
          paymentRequired: "Không đủ tín dụng để chạy tất cả các phân tích.",
          failed: "Hiện tại không thể chạy tất cả các phân tích.",
        },
      },
      tools: {
        guidelines: {
          description:
            "So sánh hồ sơ của bạn với hướng dẫn chăm sóc tiêu chuẩn và nhận gợi ý câu hỏi để hỏi bác sĩ.",
        },
        secondOpinion: {
          description:
            "Bản xem xét có cấu trúc giúp bạn biết những điều nên trao đổi với bác sĩ.",
        },
        deepSearch: {
          description: "Tìm và tóm tắt nghiên cứu y khoa kèm trích dẫn.",
        },
        trials: {
          description:
            "Khám phá các thử nghiệm lâm sàng có thể phù hợp với chẩn đoán và tiền sử của bạn.",
        },
        molecularTumorBoard: {
          description:
            "Hiểu báo cáo gen và giải phẫu bệnh bằng ngôn ngữ rõ ràng, dễ hiểu hơn.",
        },
        selfReports: {
          description:
            "Theo dõi triệu chứng, tác dụng phụ và cảm nhận của bạn theo thời gian.",
        },
        messages: {
          description: "Nhắn tin an toàn với nhóm người chăm sóc của bạn.",
        },
        marketplace: {
          description:
            "Tùy chọn đóng góp dữ liệu cho các chương trình nghiên cứu (có sự đồng ý).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "Đội ngũ hỗ trợ",
      recentPatients: "Bệnh nhân gần đây",
      supportHub: "Trung tâm hỗ trợ",
      proxyPatients: "Bệnh nhân ủy quyền",
      proxyPatientsCountTemplate: "Bệnh nhân ủy quyền ({count})",
      patientsCountTemplate: "Người tôi hỗ trợ ({count})",
      items: {
        overview: "Trang chủ",
        myPatients: "Người tôi hỗ trợ",
        todos: "Việc cần làm",
        messages: "Tin nhắn",
      },
      roleCard: {
        title: "Vai trò hỗ trợ",
        description:
          "Bạn có thể xem hồ sơ được chia sẻ và nhắn tin an toàn, tùy theo quyền mà mỗi người cấp cho bạn.",
      },
    },
    access: {
      audit: {
        title: "Hoạt động gần đây",
        timeframeLabel: "Khoảng thời gian",
        timeframePlaceholder: "Khoảng thời gian",
        filterLabel: "Bộ lọc",
        filterPlaceholder: "Tất cả hoạt động",
        timeframes: {
          all: "Tất cả thời gian",
          "24h": "24 giờ qua",
          "7d": "7 ngày qua",
          "30d": "30 ngày qua",
        },
        filters: {
          all: "Tất cả hoạt động",
        },
        empty: {
          none: "Chưa có hoạt động không gian làm việc nào được ghi lại.",
          filtered: "Không có hoạt động nào khớp với bộ lọc của bạn.",
        },
        actorFallback: "Hệ thống",
        actions: {
          showMore: "Xem thêm",
          showLess: "Xem ít hơn",
        },
        roles: {
          admin: "Quản trị viên",
          patient: "Bệnh nhân",
          supportTeam: "Đội hỗ trợ",
          unknown: "Không xác định",
        },
        resourceTypes: {
          patient_workspace: "Không gian làm việc của bệnh nhân",
          document: "Tài liệu",
          message: "Tin nhắn",
          message_thread: "Luồng tin nhắn",
          task: "Công việc",
          caregiver_access: "Quyền truy cập của người chăm sóc",
          audit_log: "Nhật ký kiểm toán",
          data_campaign: "Chiến dịch dữ liệu",
          credits: "Điểm",
        },
      },
      relativeFallback: "gần đây",
    },
    overview: {
      title: "Tổng quan",
      breadcrumb: "Tổng quan",
      welcomeBack: "Chào mừng bạn trở lại",
      healthSummary: "Tổng quan tình trạng sức khỏe của bạn.",
      mobileSummary: {
        ...patientOverviewMobileSummaryFallback,
        withTasks: "Bạn có {count} nhiệm vụ đang chờ để xem lại.",
        withDocuments: "Hồ sơ mới nhất của bạn đang được xử lý.",
        allClear:
          "Mọi thứ có vẻ ổn. Hãy kiểm tra dòng thời gian để xem cập nhật.",
        nextStep: "Xem chi tiết",
      },
      nextSteps: {
        firstTimeTitle: "Bắt đầu từ đây",
        firstTimeDescription:
          "Tải lên hồ sơ đầu tiên và chúng tôi sẽ giúp bạn sắp xếp các thông tin quan trọng.",
        title: "Bước tiếp theo",
        description: "Danh sách kiểm tra ngắn giúp bạn cảm thấy gọn gàng hơn.",
        allSetTitle: "Bạn đã sẵn sàng",
        allSetDescription: "Chọn điều bạn muốn làm tiếp theo.",
        progressTemplate: "{completed}/{total} đã xong",
        addTask: "Thêm việc",
        steps: {
          upload: "Tải lên hồ sơ",
          invite: "Mời ai đó vào vòng chăm sóc của bạn",
          tasksOrNotes: "Thêm việc hoặc ghi chú triệu chứng",
        },
      },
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
        "Dòng thời gian sẽ tự động cập nhật khi bạn thêm tài liệu mới. Bạn cũng có thể chủ động ghi lại các cuộc hẹn hoặc đợt điều trị.",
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
        "Muốn chia sẻ với nhóm người chăm sóc? Gắn thẻ ghi chú để họ nhận được cập nhật.",
      symptom: "Triệu chứng:",
      unableToLoadDashboard: "Không thể tải trang chủ",
      unableToLoadDashboardDescription:
        "Vui lòng làm mới trang hoặc thử lại sau.",
      workflowIllustrations: {
        title: "Hành trình Polaris của bạn",
        description:
          "Chuyển đổi hồ sơ y tế thành dòng thời gian có cấu trúc, trang chủ chỉ số sinh học và hướng dẫn lâm sàng rõ ràng chỉ trong ba bước.",
        cta: "Bắt đầu",
        steps: {
          uploadRecords: {
            title: "Tải lên hồ sơ y tế",
            description:
              "Kéo thả hình ảnh, ghi chú và báo cáo xét nghiệm. Polaris sắp xếp từng trang và tự động trích xuất biomarker, thuốc và ngữ cảnh lần khám.",
            badge: "Tài liệu",
          },
          seeTimeline: {
            title: "Xem dòng thời gian",
            description:
              "Mỗi tài liệu sẽ nuôi dưỡng dòng thời gian Polaris, làm nổi bật các mốc quan trọng và biomarker để bạn theo dõi xu hướng mà không cần bảng tính phức tạp.",
            badge: "Dòng thời gian",
          },
          reviewGuidelines: {
            title: "Xem lại hướng dẫn",
            description:
              "Hệ thống tự động đối chiếu với các hướng dẫn điều trị chuẩn (như NCCN/ESMO) để lọc ra thông tin phù hợp nhất, nêu bật các xét nghiệm còn thiếu và giúp bạn chuẩn bị kỹ càng cho những cuộc trao đổi chuyên sâu.",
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
              title: "Không gian làm việc Tìm kiếm chuyên sâu",
              description:
                "Đặt câu hỏi phức tạp trên tài liệu, nghiên cứu mới nhất và bộ dữ liệu tham chiếu—Polaris trích dẫn nguồn cho mọi câu trả lời.",
              tag: "Nghiên cứu",
              highlights: ["Câu trả lời xuyên tài liệu", "Thông tin đã lưu"],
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
      title: "Trang chủ Nhóm người chăm sóc",
      metaTitle: "Trang chủ Nhóm người chăm sóc",
      nameFallback: "Thành viên Nhóm người chăm sóc",
      breadcrumb: "Trang chủ",
      goToQueue: "Đi tới hàng đợi",
      myPatients: "Bệnh nhân của tôi",
      welcomeBack: "Chào mừng bạn quay lại, {name}!",
      supportingPatient: "Bạn đang đồng hành cùng {count} bệnh nhân.",
      supportingPatients: "Bạn đang đồng hành cùng {count} bệnh nhân.",
      description:
        "Đây là không gian dành riêng cho bạn để quản lý các kết nối, cập nhật thông tin và trao đổi một cách an toàn.",
      professionalMembership: {
        title: "Thành viên",
        enabledBadge: "Chuyên nghiệp",
        disabledBadge: "Tiêu chuẩn",
        enabledDescription:
          "Tư cách thành viên chuyên nghiệp đang hoạt động. Bạn có thể truy cập Trình tạo dữ liệu lâm sàng HIS/EMR và các công cụ Giáo dục bệnh nhân từ bảng điều khiển này.",
        disabledDescription:
          "Tư cách thành viên chuyên nghiệp vẫn chưa được kích hoạt cho tài khoản này.",
      },
      uploadLinks: {
        title: "Patient upload link",
        description:
          "Share a one-time link so this patient can upload records without signing in. The link expires within 24 hours.",
        createButton: "Create upload link",
        creating: "Creating…",
        activeBadge: "Active",
        revokedBadge: "Unavailable",
        copyButton: "Copy link",
        revokeButton: "Revoke link",
        revoking: "Revoking…",
        empty: "No upload link has been created for this patient.",
        activeDescription:
          "Anyone with this URL can make one upload submission for this managed patient before the link expires.",
        revokedDescription:
          "This link has expired, was used, or was revoked. Create a new link when uploads are needed again.",
        agreementAcceptedTemplate: "Agreement accepted {date}",
        lastUsedTemplate: "Last used {date}",
        neverUsed: "Not used yet",
        toasts: {
          created: "Upload link is ready.",
          revoked: "Upload link revoked.",
          copied: "Upload link copied.",
          copyFailed: "We couldn't copy the link. Select and copy it manually.",
          failed: "Upload link action failed.",
        },
      },
      professionalTools: {
        title: "Công cụ chuyên nghiệp",
        badge: "Chuyên nghiệp",
        description:
          "Khởi chạy các báo cáo dành cho bác sĩ lâm sàng cho bệnh nhân proxy ngay từ bảng điều khiển của bạn.",
        hisExportTitle: "Trình tạo dữ liệu lâm sàng HIS/EMR",
        hisExportDescription:
          "Tạo dữ liệu lâm sàng có cấu trúc và ghi chú tường thuật phù hợp với hệ thống y tế.",
        patientEducationTitle: "Báo cáo giáo dục bệnh nhân",
        patientEducationDescription:
          "Tạo tài liệu hướng dẫn bằng ngôn ngữ đơn giản để bệnh nhân và gia đình mang về.",
        launchTitle: "Khởi chạy cho bệnh nhân proxy",
        launchLabel: "Mở Explore của {name}",
        patientNameFallback: "bệnh nhân proxy",
        noProxyPatients:
          "Tạo bệnh nhân proxy để mở khóa các công cụ này trong không gian làm việc dành riêng cho bệnh nhân.",
      },
      activePatients: "Bệnh nhân đang hoạt động",
      secureAccess: "Bạn có quyền truy cập an toàn",
      pendingInvitations: "Lời mời đang chờ xử lý",
      waitingResponse: "Đang chờ phản hồi của bạn",
      unreadThreads: "Chủ đề chưa đọc",
      newMessages: "Tin nhắn mới cần xem lại",
      activePatientsCount: "Bệnh nhân đang hoạt động ({count})",
      secureAccessDescription:
        "Bạn có quyền truy cập an toàn vào hồ sơ của các bệnh nhân sau.",
      readyToSupport: "Sẵn sàng hỗ trợ",
      readyToSupportDescription:
        "Khi bệnh nhân chấp nhận lời mời tham gia nhóm chăm sóc, hồ sơ của họ sẽ xuất hiện tại đây.",
      pendingInvitationsCount: "Lời mời đang chờ xử lý ({count})",
      acceptInvitations:
        "Chấp nhận lời mời để bắt đầu đồng hành cùng họ trên hành trình sức khỏe.",
      allCaughtUp: "Tất cả đã được xử lý",
      noPendingInvitations: "Bạn hiện không có lời mời nào đang chờ.",
      relationship: "Mối quan hệ:",
      unreadMessages: "Tin nhắn chưa đọc",
      upToDate: "Đã cập nhật",
      joined: "Đã tham gia",
      invited: "Đã mời",
      viewMessages: "Xem tin nhắn",
      manageAccess: "Quản lý quyền truy cập",
      invitationPending: "Lời mời đang chờ xử lý",
      reviewInvitation: "Xem lại lời mời",
      justNow: "vừa xong",
      priorityInbox: {
        title: "Hộp thư ưu tiên",
        description: "Các mục khẩn cấp cần sự chú ý ngay lập tức của bạn.",
        viewAll: "Xem toàn bộ hàng đợi",
      },
      upcomingTasks: {
        title: "Nhiệm vụ sắp tới",
        description:
          "Các nhiệm vụ đã lên lịch và thời hạn cho bệnh nhân của bạn.",
        empty: "Không có nhiệm vụ sắp tới.",
        dueToday: "Đến hạn hôm nay",
        overdueLabel: "Nhiệm vụ quá hạn",
      },
      quickActions: {
        openQueue: "Mở hàng đợi",
        newMessage: "Tin nhắn mới",
        viewPatients: "Xem bệnh nhân",
      },

      creditsCard: {
        title: "Tín dụng",
        unavailable: "Tín dụng hiện không khả dụng",
        cta: "Mua tín dụng",
        analysesRemaining: {
          singular: "phân tích còn lại",
          pluralTemplate: "phân tích còn lại",
        },
        balance: "Số dư",
        freeTrial: "Dùng thử miễn phí",
        used: "Đã dùng",
        freeTrialProgress:
          "Còn lại {remaining} trong {total} tín dụng miễn phí",
      },
      proxy: {
        sectionTitle: "Bệnh nhân ủy quyền",
        createButton: "Tạo bệnh nhân ủy quyền",
        createTitle: "Tạo bệnh nhân ủy quyền",
        createDescription:
          "Tạo một tài khoản bệnh nhân mà bạn quản lý thay mặt cho họ.",
        creating: "Đang tạo…",
        nameLabel: "Họ và tên",
        dateOfBirthLabel: "Ngày sinh",
        primaryDiagnosisLabel: "Chẩn đoán chính",
        diagnosisStageLabel: "Giai đoạn chẩn đoán",
        namePlaceholder: "Họ và tên",
        diagnosisPlaceholder: "ví dụ: Ung thư vú",
        stagePlaceholder: "ví dụ: Giai đoạn II",
        emptyState:
          "Chưa có bệnh nhân ủy quyền nào. Hãy tạo một người để quản lý hồ sơ của họ thay mặt họ.",
        managingBanner: "Đang quản lý thay mặt cho {patientName}",
        backToOverview: "Quay lại tổng quan",
        deleteConfirm:
          "Bạn có chắc chắn muốn xóa bệnh nhân ủy quyền này không? Dữ liệu của họ sẽ không còn truy cập được nữa.",
        deleteButton: "Xóa bệnh nhân ủy quyền",
        settings: "Mở bảng điều khiển",
        settingsTitle: "Cài đặt bệnh nhân",
        maxReached:
          "Bạn đã đạt đến số lượng tối đa là {max} bệnh nhân ủy quyền.",
      },
      recentActivity: "Hoạt động gần đây",
    },
    billing: {
      breadcrumb: "Thanh toán",
      pageTitle: "Thanh toán & Tín dụng",
      pageDescription: "Quản lý tín dụng và xem lịch sử giao dịch",
      stripeProduct: {
        name: "Tín dụng phân tích",
        descriptionTemplate:
          "Tín dụng cho dịch vụ phân tích bằng AI. {creditsPerAnalysis} tín dụng = 1 lần phân tích.",
      },
      balance: {
        title: "Số dư tín dụng",
        subtitle: "Dùng tín dụng để chạy các phân tích AI",
        availableLabel: "tín dụng khả dụng",
        readyToUseTemplate: {
          singular: "1 tín dụng sẵn sàng sử dụng",
          pluralTemplate: "{count} tín dụng sẵn sàng sử dụng",
        },
        reservedSuffixTemplate:
          ", cộng thêm {count} tín dụng được giữ cho tác vụ đang chạy",
        freeTrialRunsTemplate: {
          singular: "Còn 1 lượt dùng thử miễn phí",
          pluralTemplate: "Còn {count} lượt dùng thử miễn phí",
        },
        freeTrialCreditsTemplate: {
          singular: "1 tín dụng dùng thử miễn phí khả dụng",
          pluralTemplate: "{count} tín dụng dùng thử miễn phí khả dụng",
        },
        lifetimePurchased: "Tổng đã mua",
        lifetimeUsed: "Tổng đã dùng",
        purchaseCta: "Mua tín dụng",
        compactLabel: {
          singular: "1 tín dụng",
          pluralTemplate: "{count} tín dụng",
        },
        freeTrialBadge: {
          singular: "1 tín dụng miễn phí",
          pluralTemplate: "{count} tín dụng miễn phí",
        },
        creditDeductedToastTitle: "Tín dụng đã sử dụng",
        creditDeductedToastMessage: {
          singular: "1 tín dụng đã được khấu trừ",
          pluralTemplate: "{count} tín dụng đã được khấu trừ",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Hết thời gian dùng thử",
          insufficient: "Cần tín dụng",
        },
        descriptions: {
          expired:
            "Bạn đã dùng hết tín dụng dùng thử miễn phí. Hãy mua tín dụng để tiếp tục sử dụng {serviceName}.",
          insufficient:
            "Bạn không đủ tín dụng để chạy {serviceName}. Mỗi lần phân tích cần {credits} tín dụng.",
        },
        serviceNameFallback: "dịch vụ này",
        balanceLabel: {
          singular: "1 tín dụng khả dụng",
          pluralTemplate: "{count} tín dụng khả dụng",
        },
        freeTrialRunsLabel: {
          singular: "Còn 1 lượt miễn phí",
          pluralTemplate: "Còn {count} lượt miễn phí",
        },
        freeTrialCreditsLabel: {
          singular: "1 tín dụng dùng thử miễn phí",
          pluralTemplate: "{count} tín dụng dùng thử miễn phí",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Mua tín dụng",
          viewBilling: "Xem thanh toán",
        },
        banner: {
          title: "Cần tín dụng để chạy phân tích",
          purchase: "Mua",
        },
      },
      purchaseDialog: {
        title: "Mua tín dụng",
        descriptionTemplate:
          "{creditsPerAnalysis} tín dụng = 1 phân tích. $" +
          "{pricePerCredit} mỗi tín dụng ($" +
          "{pricePerAnalysis} mỗi phân tích).",
        quickSelectLabel: "Chọn nhanh",
        popularBadge: "Phổ biến",
        analysisCount: {
          singular: "1 phân tích",
          pluralTemplate: "{count} phân tích",
        },
        customAmountLabel: "Hoặc nhập số lượng tùy chọn",
        customAmountPlaceholder: "Tối thiểu {minCredits} tín dụng",
        customAmountError: "Mua tối thiểu {minCredits} tín dụng (1 phân tích)",
        summaryLabel: "{count} tín dụng",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "Mua {credits} tín dụng với $" + "{price}",
          processing: "Đang xử lý…",
        },
        stripeNote: "Thanh toán an toàn qua Stripe",
      },
      pricing: {
        title: "Bảng giá",
        description: "Giá đơn giản, minh bạch cho dịch vụ AI",
        perCredit: "Theo tín dụng",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} tín dụng = 1 phân tích ($" +
          "{pricePerAnalysis} mỗi phân tích)",
        bullets: {
          cached: "Xem kết quả đã lưu luôn miễn phí",
          refund: "Hoàn tiền nếu phân tích thất bại",
          neverExpire: "Tín dụng không hết hạn",
        },
        purchaseCta: "Mua tín dụng",
      },
      transactions: {
        title: "Lịch sử giao dịch",
        description: "Giao dịch tín dụng gần đây của bạn",
        empty: "Chưa có giao dịch",
        headers: {
          date: "Ngày",
          type: "Loại",
          service: "Dịch vụ",
          description: "Mô tả",
          amount: "Số lượng",
        },
        badgeLabels: {
          purchase: "Mua",
          usage: "Dùng",
          freeTrial: "Dùng thử",
          refund: "Hoàn tiền",
          reservation: "Giữ chỗ",
          release: "Giải phóng",
        },
        serviceLabels: {
          document_ingestion: "Tải lên & xử lý tài liệu",
          guideline_analysis: "Phân tích diễn giải hướng dẫn",
          guideline_recommendation: "Đề xuất diễn giải hướng dẫn",
          second_opinion: "Ý kiến thứ hai",
          deep_search: "Tìm kiếm chuyên sâu",
          trial_matcher: "Ghép cặp thử nghiệm lâm sàng",
          molecular_tumor_board: "Diễn giải bệnh lý phân tử",
          fallback: "{service}",
        },
      },
      apiErrors: {
        paymentNotConfigured: "Chưa cấu hình xử lý thanh toán",
        invalidJsonBody: "Nội dung JSON không hợp lệ",
        invalidCreditsTemplate:
          "Số tín dụng phải là số nguyên lớn hơn hoặc bằng {minCredits}",
        checkoutFailed: "Không thể tạo phiên thanh toán",
      },
    },
    documents: {
      title: "Kho tài liệu",
      breadcrumb: "Tài liệu",
      pageTitle: "Kho tài liệu cá nhân",
      pageDescription:
        "Nơi lưu trữ an toàn cho toàn bộ hồ sơ sức khỏe của bạn. Dễ dàng theo dõi trạng thái xử lý và khám phá những thông tin chi tiết mà AI tìm thấy trong từng tài liệu.",
      mobileSummary: {
        text: "Tải lên và sắp xếp hồ sơ sức khỏe của bạn với bản tóm tắt AI nhanh.",
        nextStep: "Tải lên tài liệu",
      },
      untitledDocument: "Tài liệu chưa có tiêu đề",
      upload: {
        dragDrop: "Kéo thả tài liệu vào đây, hoặc ",
        browse: "chọn tệp từ máy",
        acceptsTemplate: "Hỗ trợ PDF, JPEG, PNG · tối đa {size}MB mỗi tệp",
        modes: {
          single: "Tài liệu đơn",
          multipage: "Báo cáo nhiều trang",
        },
        recoveredReport: {
          title: "Báo cáo nhiều trang",
          description: "Thêm ảnh trang theo đúng thứ tự.",
          addPages: "Thêm trang",
          upload: "Tải báo cáo đã khôi phục lên",
          pageLabelTemplate: "Trang {page}",
          removePage: "Xóa trang",
          moveEarlier: "Chuyển lên trước",
          moveLater: "Chuyển xuống sau",
          minPagesMessage: "Thêm ít nhất 2 trang.",
          maxPagesMessage: "Tối đa 15 trang cho mỗi báo cáo đã khôi phục.",
          successTemplate:
            "{file} đã được tải lên thành một báo cáo đã khôi phục.",
        },
        features: {
          triage: {
            title: "Tự động phân loại",
            description:
              "Hệ thống sẽ ngay lập tức đưa tài liệu vào hàng đợi để AI xử lý và trích xuất thông tin.",
          },
          storage: {
            title: "Lưu trữ an toàn",
            description:
              "Tệp được lưu trong bucket Cloudflare đã cấu hình. Xử lý AI tùy chọn chỉ có thể dùng nhà cung cấp đã công bố khi được bật rõ ràng.",
          },
        },
        messages: {
          invalidTypeTemplate:
            "Rất tiếc, định dạng tệp {file} chưa được hỗ trợ.",
          tooLargeTemplate: "Tệp {file} vượt quá giới hạn cho phép {size}MB.",
          successTemplate: "Đã tải lên {file} thành công.",
          unexpectedResponse: "Máy chủ phản hồi không mong đợi.",
          unsupportedFileSignature: "Chữ ký tệp không được hỗ trợ.",
          signatureNotRecognised:
            "Không nhận diện được chữ ký tệp. Vui lòng tải lên tệp PDF, JPEG hoặc PNG.",
          mimeMismatchWarningTemplate:
            "Phát hiện nội dung {detectedMime} mặc dù tệp được khai báo là {declaredMime}.",
          uploadFailed: "Tải lên thất bại. Vui lòng thử lại.",
          uploadQueuedForRetry:
            "Tài liệu đã được tải lên, nhưng chưa thể bắt đầu xử lý. Chúng tôi sẽ tự động thử lại.",
          paymentRequiredToast:
            "Nạp thêm tín dụng để tải lên và xử lý tài liệu.",
          onlyPatientsCanUploadDocuments:
            "Chỉ bệnh nhân mới có thể tải lên tài liệu.",
          documentFileRequired: "Bắt buộc có tệp tài liệu.",
          processingStarted: "Đã tải lên tài liệu. Quá trình xử lý đã bắt đầu.",
          unreachable: "Không thể kết nối đến máy chủ.",
          duplicate: {
            alreadyUploadedToast: "Tệp này đã được tải lên rồi.",
            alreadyUploadedInline: "Đã tải lên.",
            viewDocument: "Xem tài liệu",
          },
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
        updatedTemplate: "Cập nhật {relative}",
        source: "Nguồn",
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
          "Chỉnh sửa bản tóm tắt Markdown bên dưới. Các thay đổi sẽ thay thế kết quả AI hiển thị ở tab Toàn văn.",
        reviewPlaceholder:
          "Thêm Markdown đã tinh chỉnh để bệnh nhân và trợ lý có thể đọc.",
        tabs: {
          fullText: "Toàn văn",
          original: "Bản gốc",
          review: "Xem lại",
        },
        validation: {
          addMarkdownBeforeSave: "Thêm nội dung Markdown trước khi lưu.",
          addMarkdownBeforeReview:
            "Thêm nội dung Markdown trước khi đánh dấu đã xem.",
        },
        actionMessages: {
          missingDocumentReference: "Thiếu tham chiếu tài liệu.",
          retryQueued: "Đã đưa vào hàng đợi thử lại.",
          invalidPriority: "Mức ưu tiên không hợp lệ.",
          priorityUpdatedTemplate: "Đã cập nhật mức ưu tiên thành {priority}.",
          priorityAlreadySetTemplate:
            "Tài liệu đã được đặt ở mức ưu tiên {priority}.",
          noteRequired: "Bắt buộc nhập ghi chú.",
          annotationAdded: "Đã thêm ghi chú.",
          invalidAnnotationPayload: "Dữ liệu chú thích không hợp lệ.",
          unsupportedAction: "Hành động không được hỗ trợ.",
          requestFailed: "Yêu cầu thất bại. Vui lòng thử lại.",
          onlyPatientsCanManageDocuments:
            "Chỉ bệnh nhân mới có thể quản lý tài liệu.",
          documentDetailsUpdated: "Đã cập nhật chi tiết tài liệu.",
          documentRemoved: "Đã xóa tài liệu.",
          onlyPatientsCanEditDocuments:
            "Chỉ bệnh nhân mới có thể chỉnh sửa tài liệu.",
          markdownContentRequired: "Bắt buộc có nội dung Markdown.",
          documentMarkdownUpdated: "Đã cập nhật Markdown của tài liệu.",
          onlyPatientsCanReprocessDocuments:
            "Chỉ bệnh nhân mới có thể xử lý lại tài liệu.",
          documentReprocessingRequested: "Đã yêu cầu xử lý lại tài liệu.",
          documentNotFound: "Không tìm thấy tài liệu.",
          documentDataUnavailable: "Dữ liệu tài liệu không khả dụng.",
          documentQueueNotConfigured:
            "Hàng đợi tài liệu chưa được cấu hình. Vui lòng liên hệ bộ phận hỗ trợ.",
          documentTypeCannotBeReprocessedAutomatically:
            "Loại tài liệu này không thể được xử lý lại tự động.",
          noMetadataChangesDetected: "Không phát hiện thay đổi siêu dữ liệu.",
          documentNotProcessedYet:
            "Tài liệu chưa được xử lý. Vui lòng thử lại sau.",
          structuredDataUpdateFailed:
            "Chúng tôi đã lưu Markdown của bạn, nhưng không thể cập nhật dữ liệu có cấu trúc. Vui lòng thử lại.",
          unsupportedExportFormat: "Định dạng xuất không được hỗ trợ.",
        },
        status: {
          saving: "Đang lưu…",
          notReviewed: "Chưa xem",
          reviewedByCareTeam: " · Được đội ngũ chăm sóc xem lại",
          reviewedTemplate: "Đã xem {relative}{reviewer}",
        },
        processing: {
          completed: "Hoàn tất",
          failed: "Thất bại",
          canceled: "Đã hủy",
          manualReview: "Xem lại thủ công",
          queued: "Trong hàng đợi",
          steps: {
            contentIngestion: "Nhập nội dung…",
            geminiExtraction: "Trích xuất AI…",
            structuredExtraction: "Trích xuất có cấu trúc…",
            entityPersistence: "Lưu thực thể…",
            processing: "Đang xử lý…",
          },
        },
        markAsReviewed: "Đánh dấu đã xem",
        reviewOptionalLabel: "Bước tùy chọn",
        notReviewedYet: "Chưa được xem lại.",
        reviewStatusNotReviewed: "Chưa xem",
        reviewedByCareTeam: "Được đội ngũ chăm sóc xem lại",
        reprocessWithGemini: "Xử lý lại bằng AI",
        reprocessing: "Đang xử lý lại…",
        extractionDetails: "Chi tiết trích xuất",
        extractionModelLabel: "Mô hình",
        extractionLatencyLabel: "Độ trễ",
        extractionFileSizeLabel: "Kích thước tệp",
        extractionStrategyLabel: "Chiến lược",
        extractionReviewedLabel: "Trạng thái xem lại",
        manualReviewLabel: "Xem lại thủ công",
        geminiPdfLabel: "PDF AI",
        geminiImageLabel: "Hình ảnh AI",
        downloadOriginal: "Tải xuống bản gốc",
        addNotePlaceholder: "Thêm ghi chú hoặc quan sát…",
        contextOptional: "Bối cảnh (tùy chọn)",
        useSelectedText: "Sử dụng văn bản đã chọn",
        pasteExcerptPlaceholder:
          "Dán đoạn trích liên quan hoặc để Polaris ghi lại một điểm nổi bật.",
        maxCharacters:
          "Tối đa 500 ký tự. Lựa chọn được lưu cùng với ghi chú của bạn.",
        saving: "Đang lưu…",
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
          "Kết quả xét nghiệm, hình ảnh, giấy giới thiệu…",
        saveChanges: "Lưu thay đổi",
        retryIngestion: "Thử lại quá trình nhập liệu",
        jobStatus: {
          completed: "Hoàn thành",
          failed: "Thất bại",
          canceled: "Đã hủy",
          needsManualReview: "Cần xem xét thủ công",
          queued: "Đang chờ trong hàng đợi",
          processing: "Đang xử lý…",
          contentIngestion: "Đang nhập nội dung…",
          geminiExtraction: "Đang trích xuất AI…",
          structuredExtraction: "Đang trích xuất có cấu trúc…",
          entityPersistence: "Đang lưu trữ thực thể…",
        },
        requeuing: "Đang xếp hàng lại…",
        retryIngestionDescription:
          "Gửi lại tài liệu này vào hàng đợi nhập liệu. Sử dụng nếu nó bị kẹt trong quá trình xử lý hoặc gần đây đã thất bại.",
        returnToStandardPriority: "Quay lại mức độ ưu tiên tiêu chuẩn",
        escalateToHighPriority: "Nâng lên mức độ ưu tiên cao",
        standardPriorityDescription:
          "Mức độ ưu tiên tiêu chuẩn định tuyến tài liệu qua hàng đợi xử lý hàng loạt thông thường.",
        highPriorityDescription:
          "Mức độ ưu tiên cao sẽ chuyển tài liệu đến hàng đợi ưu tiên.",
        updating: "Đang cập nhật…",
        dangerZone: "Vùng nguy hiểm",
        dangerZoneDescription:
          "Xóa sẽ xóa tài liệu này và các thông tin chi tiết liên quan.",
        deleteDocument: "Xóa tài liệu",
        deleteDocumentTitle: "Xóa tài liệu này?",
        deleteDocumentDescription:
          "Hành động này không thể hoàn tác. Tệp gốc, chú thích và thông tin chi tiết của AI sẽ bị xóa.",
        cancel: "Hủy",
        delete: "Xóa",
        deleting: "Đang xóa…",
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
        statusLabel: "Trạng thái",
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
          documentDate: "Ngày",
          documentDateMissing: "Đặt ngày",
          documentDateTooltip: "Nhấp để chỉnh sửa ngày tài liệu",
          documentDateUpdated: "Đã cập nhật ngày tài liệu.",
          queueStatus: "Trạng thái hàng chờ",
          summary: "Tóm tắt",
          viewSummaryAriaTemplate: "Xem tóm tắt cho {title}",
          aiStatus: "Trạng thái AI",
          queueStatusNoJobs: "Không có tác vụ nào đang chờ",
          queueStatusWaitingTemplate: "Đang chờ phân tích từ {time}",
          queueStatusNotAvailable: "không có",
          summaryAwaiting: "Đang chờ tóm tắt từ AI",
          aiInsight: "Thông tin chi tiết AI",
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
        recoveredReport: {
          pageCountTemplate: "Đã khôi phục {count} trang",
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
        actions: {
          loadMore: "Tải thêm tài liệu",
          loadingMore: "Đang tải…",
        },
      },
    },
    assistant: {
      metaTitle: "Không gian làm việc Trợ lý",
      threadFallbackTitle: "Hội thoại không có tiêu đề",
      sessionFromTemplate: "Phiên từ {started}",
      actions: {
        missingSessionId: "Thiếu ID phiên",
        unsupportedAction: "Hành động không được hỗ trợ",
      },
      apiErrors: {
        emptyPrompt: "Câu hỏi trống",
        failedToProcessRequest: "Không thể xử lý yêu cầu trò chuyện",
        invalidRequestBody: "Nội dung yêu cầu không hợp lệ",
        missingMessages: "Thiếu tin nhắn",
        missingSessionId: "Thiếu ID phiên",
        sessionNotFoundOrArchived: "Không tìm thấy phiên hoặc đã được lưu trữ",
      },
      breadcrumb: "Trợ lý",
      heroTitle: "Không gian Trợ lý AI",
      heroDescription:
        "Trò chuyện, nhận gợi ý nhanh và phản hồi tức thì từ AI thông minh, luôn thấu hiểu ngữ cảnh sức khỏe của bạn.",
      sidebar: {
        title: "Hội thoại",
        description: "Xem lại các cuộc trò chuyện cũ hoặc bắt đầu chủ đề mới.",
        newChatAria: "Bắt đầu trò chuyện mới",
        empty:
          "Chưa có cuộc hội thoại nào. Hãy bắt đầu trò chuyện để khởi đầu hành trình cùng người bạn đồng hành AI.",
      },
      header: {
        newConversation: "Cuộc hội thoại mới",
        updatedAgo: "Cập nhật {distance}",
        readyFirstMessage: "Sẵn sàng hỗ trợ bạn",
        messagesCount: "{count} tin nhắn",
      },
      input: {
        placeholder:
          "Hãy hỏi tôi về tóm tắt hồ sơ, gợi ý bước tiếp theo, hoặc bất kỳ thắc mắc nào…",
      },
      toasts: {
        sendFailed: "Không thể gửi tin nhắn. Vui lòng thử lại.",
        selectConversation:
          "Vui lòng chọn một cuộc hội thoại trước khi bắt đầu.",
        waitStreaming: "Vui lòng đợi phản hồi hiện tại hoàn tất.",
      },
      stats: {
        online: "Trực tuyến & Sẵn sàng",
        idle: "Đang chờ",
        prompts: "Câu hỏi",
        responses: "Phản hồi",
        thisWeek: "tuần này",
        flagged: "Đã đánh dấu",
        biomarkers: "chỉ số",
        latestDoc: "Tài liệu mới:",
        untitled: "Chưa có tiêu đề",
        nextEvent: "Sự kiện tiếp theo:",
        onDate: "vào ngày",
      },
      empty: {
        title: "Bắt đầu cuộc trò chuyện",
        description:
          "Bạn có thể hỏi về tài liệu y tế, chuẩn bị cho buổi khám sắp tới, hoặc yêu cầu tóm tắt thông tin cho người thân. Trợ lý AI luôn sẵn sàng hỗ trợ bạn từng bước một.",
        features: {
          documentAnalysis: "Phân tích tài liệu chuyên sâu",
          visitPreparation: "Chuẩn bị kỹ lưỡng cho buổi khám",
          healthSummaries: "Tóm tắt tình trạng sức khỏe",
          biomarkerInsights: "Phân tích xu hướng chỉ số sinh học",
        },
      },
    },
    messages: {
      breadcrumb: "Tin nhắn",
      pageTitle: "Tin nhắn bảo mật",
      pageDescriptionPatient:
        "Trao đổi riêng tư và an toàn với những người thân yêu trong nhóm người chăm sóc.",
      pageDescriptionCaregiver:
        "Trao đổi an toàn và riêng tư với bệnh nhân của bạn.",
      threadsTitle: "Hội thoại",
      tabs: {
        all: "Tất cả",
        archived: "Đã lưu trữ",
      },
      search: {
        placeholder: "Tìm kiếm cuộc trò chuyện…",
        noMatches: "Không tìm thấy kết quả phù hợp",
        noConversations: "Chưa có cuộc trò chuyện nào",
      },
      dateSeparator: {
        today: "Hôm nay",
        yesterday: "Hôm qua",
      },
      newMessagesDivider: "Tin nhắn mới",
      actions: {
        copy: "Sao chép văn bản",
        delete: "Xóa tin nhắn",
        deleteConfirm: "Bạn có chắc chắn muốn xóa tin nhắn này không?",
        messageActions: "Thao tác tin nhắn",
      },
      dropdown: {
        viewProfile: "Xem hồ sơ",
        archiveThread: "Lưu trữ cuộc trò chuyện",
        blockUser: "Chặn người dùng",
      },
      archive: {
        button: "Lưu trữ",
        unarchive: "Bỏ lưu trữ",
        showArchived: "Hiển thị đã lưu trữ",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "Sắp đạt giới hạn ký tự",
        attachFile: "Đính kèm tệp",
        attachFileComingSoon: "Đính kèm tệp (Sắp ra mắt)",
      },
      emptyThreads: {
        title: "Chưa có tin nhắn",
        descriptionPatient:
          "Hãy mời người thân hoặc bạn bè tham gia vòng tròn chăm sóc để bắt đầu trò chuyện.",
        descriptionCaregiver:
          "Khi bệnh nhân mời bạn tham gia nhóm người chăm sóc, cuộc trò chuyện sẽ xuất hiện tại đây.",
      },
      statusLabels: {
        sending: "Đang gửi",
        sent: "Đã gửi",
        delivered: "Đã chuyển",
        read: "Đã đọc",
      },
      statusAriaTemplate: "Tin nhắn {status}",
      selectThread: {
        title: "Chọn cuộc hội thoại",
        description: "Chọn một người từ danh sách để bắt đầu nhắn tin.",
      },
      threadItem: {
        noMessages: "Chưa có tin nhắn",
      },
      threadEmptyState: {
        title: "Bắt đầu cuộc trò chuyện",
        description: "Gửi tin nhắn đầu tiên để bắt đầu.",
      },
      input: {
        label: "Nhập tin nhắn",
        placeholder: "Nhập tin nhắn… (Nhấn Cmd/Ctrl + Enter để gửi)",
        shortcutHint: "Nhấn Cmd/Ctrl + Enter để gửi",
        sendAria: "Gửi tin nhắn",
      },
      toasts: {
        sent: "Đã gửi tin nhắn",
        sentLive: "Gửi tin nhắn thành công",
        sendFailed: "Không thể gửi tin nhắn",
        deleted: "Đã xóa tin nhắn",
        archived: "Đã lưu trữ cuộc trò chuyện",
        unarchived: "Đã bỏ lưu trữ cuộc trò chuyện",
        copied: "Đã sao chép tin nhắn",
      },
      apiErrors: {
        failedToGetThread: "Không thể tải hội thoại.",
        failedToGetMessages: "Không thể tải tin nhắn.",
        failedToGetThreads: "Không thể tải danh sách hội thoại.",
        threadIdAndContentRequired: "Cần có ID hội thoại và nội dung.",
        contentRequired: "Tin nhắn không được để trống.",
        contentTooLong: "Tin nhắn quá dài (tối đa 10.000 ký tự).",
        threadIdRequired: "Cần có ID hội thoại.",
        messageIdRequired: "Cần có ID tin nhắn.",
        invalidAction: "Hành động không hợp lệ.",
        failedToSendMessage: "Không thể gửi tin nhắn.",
        failedToMarkRead: "Không thể đánh dấu tin nhắn đã đọc.",
        failedToArchiveThread: "Không thể lưu trữ hội thoại.",
        failedToDeleteMessage: "Không thể xóa tin nhắn.",
      },
    },
    caregivers: {
      metaTitle: "Nhóm người chăm sóc của tôi",
      breadcrumb: "Nhóm người chăm sóc",
      patientNameFallback: "Bệnh nhân",
      actions: {
        inviteErrorRole:
          "Chỉ bệnh nhân mới có thể mời thành viên nhóm người chăm sóc.",
        emailRequired: "Vui lòng nhập email.",
        maxInvitesError:
          "Bạn đã đạt giới hạn số lượng lời mời đang chờ (10). Vui lòng đợi các lời mời hiện tại được chấp nhận hoặc hủy bỏ chúng trước khi gửi thêm.",
        inviteErrorGeneric: "Không thể gửi lời mời.",
        invalidRequest: "Yêu cầu không hợp lệ.",
        updateError: "Không thể cập nhật quyền hạn nhóm người chăm sóc.",
        revokeError: "Không thể thu hồi quyền truy cập.",
        respondErrorRole:
          "Chỉ bệnh nhân mới có thể giải quyết yêu cầu quản lý quyền truy cập.",
        respondErrorGeneric: "Không thể cập nhật yêu cầu truy cập này.",
        resendErrorRole: "Chỉ bệnh nhân mới có thể gửi lại lời mời.",
        resendErrorGeneric: "Không thể gửi lại lời mời.",
        unsupportedAction: "Hành động không được hỗ trợ.",
        successInvite: "Đã gửi lời mời",
        successAccessRevoked: "Đã thu hồi quyền truy cập",
        successPermissionsUpdated: "Đã cập nhật quyền hạn nhóm người chăm sóc",
        successRequestUpdated: "Đã cập nhật yêu cầu truy cập.",
        successResend: "Đã gửi lại lời mời thành công",
        newRequestToast: "Đã nhận được yêu cầu quản lý quyền truy cập",
        newRequestDesc: "Xem xét và phản hồi bên dưới.",
      },
      apiErrors: {
        acceptRoleRequired:
          "Chỉ thành viên nhóm người chăm sóc mới có thể chấp nhận lời mời.",
        relationshipIdRequired: "Cần có ID mối quan hệ.",
        acceptFailed: "Không thể chấp nhận lời mời.",
        revokeFailed: "Không thể thu hồi quyền truy cập.",
      },
      pageTitle: "Nhóm người chăm sóc của tôi",
      pageDescriptionTemplate:
        "{name}, hãy mời người thân hoặc bạn bè cùng chia sẻ hành trình sức khỏe. Bạn luôn nắm quyền kiểm soát ai xem gì và có thể thay đổi quyền truy cập bất cứ lúc nào.",
      invite: {
        title: "Mời người đồng hành",
        description:
          "Gửi email mời họ tham gia. Họ sẽ cần tạo tài khoản hoặc đăng nhập để chấp nhận lời mời.",
        form: {
          emailLabel: "Email",
          emailPlaceholder: "nguoi.than@example.com",
          relationshipLabel: "Mối quan hệ (tùy chọn)",
          relationshipPlaceholder: "Mẹ, vợ/chồng, bạn thân…",
          sendButton: "Gửi lời mời",
        },
        validation: {
          alreadyInvited: "Người này đã có một lời mời đang chờ.",
          alreadyMember:
            "Người này đã là thành viên trong nhóm người chăm sóc của bạn.",
        },
      },
      empty: {
        title: "Chưa có thành viên nhóm người chăm sóc",
        description:
          "Mời người thân cùng chia sẻ gánh nặng và theo dõi sức khỏe của bạn.",
      },
      active: {
        title: "Thành viên đang hoạt động ({count})",
        description:
          "Những người thân này đã tham gia và đang đồng hành cùng bạn.",
      },
      pending: {
        title: "Lời mời đang chờ ({count})",
        description: "Đang chờ người thân chấp nhận lời mời của bạn.",
      },
      revoked: {
        title: "Đã dừng chia sẻ ({count})",
        description: "Những thành viên này không còn quyền truy cập.",
      },
      activity: {
        title: "Hoạt động của nhóm người chăm sóc",
        emptyMessage:
          "Nhóm người chăm sóc của bạn chưa truy cập không gian làm việc của bạn.",
      },
      manageRequests: {
        title: "Quản lý yêu cầu truy cập",
        description:
          "Thành viên nhóm người chăm sóc có thể yêu cầu quyền ở cấp độ quản lý từ không gian làm việc Hỗ trợ. Phê duyệt hoặc từ chối các yêu cầu đó bên dưới.",
        caregiverNameFallback: "Thành viên Nhóm người chăm sóc",
        emailPending: "Email đang chờ",
        requestedTemplate: "Đã yêu cầu {time}",
        pendingReview: "Đang chờ xét duyệt",
        actions: {
          grant: "Cấp quyền quản lý",
          deny: "Từ chối yêu cầu",
        },
      },
      card: {
        access: {
          canEditTitle: "Có thể chỉnh sửa",
          canEditDescription:
            "Thành viên này có thể giúp bạn thêm hoặc cập nhật dữ liệu sức khỏe.",
          viewOnlyTitle: "Chỉ xem",
          viewOnlyDescription:
            "Thành viên này chỉ có thể xem thông tin, không thể chỉnh sửa.",
          editToggleLabel: "Quyền chỉnh sửa",
          editToggleAriaEnable: "Bật quyền chỉnh sửa cho {name}",
          editToggleAriaDisable: "Tắt quyền chỉnh sửa cho {name}",
        },
        meta: {
          invited: "Đã mời {time}",
          accepted: "Đã chấp nhận {time}",
          revoked: "Đã dừng chia sẻ {time}",
        },
        invitationExpiry: {
          expiredTemplate: "Lời mời đã hết hạn {time}",
          expiresTemplate: "Lời mời sẽ hết hạn {time}",
        },
        actions: {
          resendInvitation: "Gửi lại lời mời",
          cancelInvitation: "Hủy lời mời",
        },
        dialogs: {
          cancelInvitation: {
            title: "Hủy lời mời?",
            descriptionTemplate:
              "Bạn có chắc muốn hủy lời mời dành cho {name} không? Họ sẽ không thể chấp nhận lời mời này nữa.",
            cancel: "Giữ lời mời",
            confirm: "Có, hủy lời mời",
          },
          revokeAccess: {
            title: "Thu hồi quyền truy cập?",
            descriptionTemplate:
              "Bạn có chắc muốn thu hồi quyền truy cập của {name} không? Họ sẽ ngay lập tức mất quyền truy cập vào thông tin sức khỏe của bạn.",
            cancel: "Giữ quyền truy cập",
            confirm: "Có, thu hồi quyền truy cập",
          },
        },
        permissionsSheet: {
          title: "Quyền truy cập",
          viewDetailsAria: "Xem chi tiết quyền",
          descriptionTemplate: "Mức quyền: {level}",
          whatTheyCanDo: "Họ có thể làm gì",
          levels: {
            manage: "Quản lý",
            view: "Chỉ xem",
          },
          items: {
            viewDocuments: {
              label: "Xem tài liệu",
              description: "Có thể xem tài liệu đã tải lên",
            },
            uploadDocuments: {
              label: "Tải lên tài liệu",
              description: "Có thể tải lên tài liệu mới",
            },
            readMessages: {
              label: "Đọc tin nhắn",
              description: "Có thể xem các luồng tin nhắn",
            },
            sendMessages: {
              label: "Gửi tin nhắn",
              description: "Có thể gửi tin nhắn cho bạn và nhóm của bạn",
            },
            viewTasks: {
              label: "Xem công việc",
              description: "Có thể xem danh sách việc cần làm và công việc",
            },
            manageTasks: {
              label: "Quản lý công việc",
              description: "Có thể tạo, chỉnh sửa và hoàn thành công việc",
            },
          },
        },
        revokeButton: "Dừng chia sẻ",
        sendingInvitation: "Đang gửi lời mời…",
        pending: "đang chờ",
        status: {
          pending: "Đang chờ",
          accepted: "Đã chấp nhận",
          revoked: "Đã dừng",
        },
      },
      toasts: {
        inviteSent: "Đã gửi lời mời thành công",
        accessRevoked: "Đã dừng chia sẻ quyền truy cập",
        permissionsUpdated: "Đã cập nhật quyền hạn thành viên",
      },
    },
    patients: {
      breadcrumb: "Bệnh nhân của tôi",
      pageTitle: "Bệnh nhân của tôi",
      pageDescriptionTemplate:
        "{name}, đây là nơi bạn kết nối với những người bạn đang hỗ trợ. Bạn có thể xem hồ sơ sức khỏe và nhắn tin bảo mật để cùng họ vượt qua mọi thử thách.",
      empty: {
        title: "Chưa kết nối với bệnh nhân nào",
        description:
          "Hãy chờ bệnh nhân mời bạn vào nhóm người chăm sóc của họ. Khi họ chấp nhận, hồ sơ của họ sẽ xuất hiện tại đây.",
      },
      active: {
        title: "Bệnh nhân đang theo dõi ({count})",
        description:
          "Bạn đang có quyền truy cập hồ sơ sức khỏe và nhắn tin với những bệnh nhân này.",
      },
      pending: {
        title: "Lời mời đang chờ ({count})",
        description:
          "Bạn có lời mời tham gia nhóm người chăm sóc chưa được chấp nhận.",
      },
      card: {
        relationshipPrefix: "Mối quan hệ: {relationship}",
        status: {
          pending: "Đang chờ",
          accepted: "Đã chấp nhận",
          revoked: "Đã dừng",
        },
        meta: {
          invited: "Đã mời {time}",
          accepted: "Đã chấp nhận {time}",
        },
        actions: {
          viewWorkspace: "Xem không gian làm việc",
          message: "Nhắn tin",
          acceptInvitation: "Chấp nhận lời mời",
        },
        pending: "đang chờ",
      },
      toasts: {
        invitationAccepted: "Đã chấp nhận lời mời",
      },
    },
    timeline: {
      breadcrumb: "Dòng thời gian",
      pageTitle: "Hành trình sức khỏe",
      pageDescription:
        "Theo dõi toàn bộ hành trình sức khỏe của bạn theo dòng thời gian, từ các sự kiện quan trọng, hồ sơ y tế cho đến những cột mốc đáng nhớ.",
      dateRange: {
        all: "Toàn bộ thời gian",
        last3m: "3 tháng gần đây",
        last6m: "6 tháng gần đây",
        last1y: "1 năm qua",
      },
      dateAgo: {
        today: "Hôm nay",
        daysAgoTemplate: "{count} ngày trước",
      },
      moreEventsTemplate: "+{count} sự kiện khác",
      eventTypes: {
        milestone: "Cột mốc quan trọng",
        document: "Tài liệu y tế",
        biomarker: "Chỉ số xét nghiệm",
        appointment: "Cuộc hẹn",
        treatment: "Đợt điều trị",
        alert: "Cảnh báo sức khỏe",
        medication: "Đơn thuốc",
        diagnosis: "Chẩn đoán",
        test: "Kết quả xét nghiệm",
        scan: "Hình ảnh chẩn đoán",
        consultation: "Tư vấn chuyên môn",
        surgery: "Phẫu thuật",
      },
      status: {
        completed: "Đã hoàn thành",
        pending: "Đang chờ",
        cancelled: "Đã hủy",
        upcoming: "Sắp tới",
      },
      severity: {
        low: "Thấp",
        medium: "Trung bình",
        high: "Cao",
      },
      filters: {
        label: "Lọc sự kiện",
        placeholder: "Chọn loại sự kiện",
        allEvents: "Tất cả sự kiện",
      },
      views: {
        enhanced: "Chế độ Chi tiết",
        classic: "Chế độ Danh sách",
      },
      showingCount: "Đang hiển thị {filtered} trên tổng số {total} sự kiện.",
      actions: {
        print: "In Dòng thời gian",
        exportCsv: "Xuất dữ liệu (CSV)",
      },
      dateUnknown: "Không rõ ngày",
      uploadedDateDetailTemplate: "Đã tải lên {date}",
      empty:
        "Chưa có sự kiện nào. Dòng thời gian sẽ tự động kể câu chuyện sức khỏe của bạn khi bạn thêm tài liệu và cập nhật thông tin.",
      group: {
        unscheduled: "Chưa lên lịch",
      },
      event: {
        sourceLinked: "Nguồn: Tài liệu đính kèm",
      },
      csv: {
        headers: {
          date: "Ngày",
          type: "Loại sự kiện",
          title: "Tiêu đề",
          description: "Chi tiết",
          documentId: "Mã tài liệu",
          status: "Trạng thái",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "Khám ban đầu",
          description:
            "Buổi hẹn đầu tiên để trao đổi về triệu chứng và tiền sử bệnh",
        },
        bloodWorkResults: {
          title: "Kết quả xét nghiệm máu",
          description: "Đã hoàn thành công thức máu và bảng chuyển hóa",
        },
        mriScan: {
          title: "Chụp MRI",
          description: "Thực hiện MRI để đánh giá tổn thương khớp",
        },
        treatmentPlanStarted: {
          title: "Bắt đầu kế hoạch điều trị",
          description: "Đã bắt đầu vật lý trị liệu và phác đồ dùng thuốc",
        },
        progressReview: {
          title: "Đánh giá tiến triển",
          description: "Tái khám hàng tháng để theo dõi tiến triển điều trị",
        },
        biomarkerUpdate: {
          title: "Cập nhật biomarker",
          description: "Các chỉ dấu viêm cho thấy cải thiện",
        },
        medicalDocumentUpload: {
          title: "Tải lên tài liệu y tế",
          description: "Đã tải lên báo cáo giới thiệu của bác sĩ chuyên khoa",
        },
        medicationInteractionAlert: {
          title: "Cảnh báo: tương tác thuốc",
          description: "Phát hiện tương tác tiềm ẩn giữa các thuốc đang dùng",
        },
        followUpAppointment: {
          title: "Lịch hẹn tái khám",
          description: "Đánh giá hàng quý với bác sĩ chăm sóc ban đầu",
        },
        newPrescription: {
          title: "Đơn thuốc mới",
          description: "Đơn thuốc đã được cập nhật",
        },
      },
      mobileSummary: {
        text: "Dòng thời gian có cấu trúc về hành trình sức khỏe của bạn, được tự động cập nhật từ hồ sơ.",
        nextStep: "Xem sự kiện gần đây",
      },
    },
    selfReports: {
      page: {
        cardTitle: "Tự báo cáo của bệnh nhân",
        cardDescription:
          "Xem các triệu chứng, tâm trạng và trải nghiệm do bệnh nhân báo cáo.",
        viewOnlyTitle: "Quyền chỉ xem",
        viewOnlyDescription:
          "Bạn chỉ có quyền xem các tự báo cáo của bệnh nhân này. Bạn không thể thêm mục mới.",
        filterLabel: "Danh mục:",
        filterPlaceholder: "Lọc theo danh mục",
        filterAll: "Tất cả danh mục",
        countTemplate: "Tìm thấy {count} báo cáo",
        fallbackTitle: "Tự báo cáo",
        severityLabel: "Mức độ {value}",
      },
      breadcrumb: "Nhật ký sức khỏe",
      pageTitle: "Ghi chú cá nhân",
      pageDescription:
        "Nơi ghi lại những cảm nhận hàng ngày, triệu chứng và bất kỳ thay đổi nào về sức khỏe của bạn.",
      assistantSummary: {
        empty:
          "Chưa có tự báo cáo nào. Hãy thêm một ghi chú ngắn để trợ lý nhận diện xu hướng cho đội hỗ trợ của bạn.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " về {symptom}",
        dateLabelTemplate: " ghi nhận {date}",
        summaryOneTemplate:
          "Gần nhất: {category}{severityLabel}{symptomLabel}{dateLabel}. Tổng cộng 1 ghi chú.",
        summaryManyTemplate:
          "Gần nhất: {category}{severityLabel}{symptomLabel}{dateLabel}. Tổng cộng {count} ghi chú.",
      },
      filter: {
        label: "Lọc ghi chú",
        placeholder: "Chọn danh mục",
        all: "Tất cả danh mục",
      },
      empty:
        "Chưa có ghi chú nào. Hãy thử viết nhật ký sức khỏe đầu tiên để trợ lý AI hiểu bạn rõ hơn.",
      list: {
        symptom: "Triệu chứng: {value}",
        severity: "Mức độ: {value}",
      },
      dialog: {
        trigger: "Viết nhật ký",
        title: "Ghi lại nhật ký sức khỏe",
        description:
          "Những ghi chép nhỏ hàng ngày sẽ giúp bác sĩ và người thân hiểu rõ hơn về tình trạng của bạn giữa các lần thăm khám.",
        form: {
          categoryLabel: "Danh mục",
          categoryPlaceholder: "ví dụ: Triệu chứng, Cảm xúc…",
          categorySuggestionsLabel: "Gợi ý nhanh",
          categorySuggestions: {
            symptom: "Triệu chứng",
            mood: "Tâm trạng",
            medication: "Thuốc",
            treatment: "Điều trị",
            sleep: "Giấc ngủ",
            energy: "Năng lượng",
          },
          recordedLabel: "Thời gian ghi nhận",
          symptomLabel: "Triệu chứng (nếu có)",
          symptomPlaceholder: "Bạn nhận thấy thay đổi gì?",
          severityLabel: "Mức độ ảnh hưởng",
          severityPlaceholder: "Chọn mức độ",
          severityOptions: {
            none: "Không có",
            mild: "Nhẹ",
            moderate: "Trung bình",
            severe: "Nặng",
            critical: "Nghiêm trọng",
          },
          notesLabel: "Chi tiết",
          notesPlaceholder:
            "Hôm nay bạn cảm thấy thế nào? Hãy chia sẻ bất cứ điều gì bạn đang nghĩ…",
          saveButton: "Lưu nhật ký",
          saving: "Đang lưu…",
          cancel: "Hủy bỏ",
        },
        dictation: {
          start: "Dùng micrô",
          startAria: "Dùng micrô để đọc báo cáo tự ghi",
          disclosureTitle: "Trước khi truy cập micrô",
          disclosureDescription:
            "Nếu tiếp tục, âm thanh từ micrô sẽ được truyền đến Google để chép lời trực tiếp cho đến khi bạn dừng hoặc rời khỏi trang này. Polaris không lưu bản ghi âm. Không có nội dung nào được thêm vào hồ sơ sức khỏe của bạn cho đến khi bạn xem lại và lưu báo cáo tự ghi.",
          disclosureContinue: "Tiếp tục bằng micrô",
          disclosureCancel: "Để sau",
          stop: "Dừng",
          cancel: "Hủy đọc giọng nói",
          listening: "Đang nghe... hãy nói tự nhiên, rồi dừng lại để xem lại.",
          useTranscript: "Dùng bản chép lời",
          drafting: "Đang tạo bản nháp...",
          generated: "Đã tạo từ giọng nói. Hãy xem lại trước khi lưu.",
          safetyReminder:
            "Ghi chú này đề cập đến triệu chứng khẩn cấp. Hãy liên hệ dịch vụ cấp cứu hoặc nhóm chăm sóc nếu đây có thể là tình huống khẩn cấp.",
          draftError:
            "Chúng tôi không thể tự động cấu trúc lời nói. Bản chép lời đã được đưa vào phần ghi chú để xem lại.",
          errors: {
            "microphone-unavailable":
              "Quyền truy cập micrô bị chặn hoặc không khả dụng. Bạn vẫn có thể nhập ghi chú.",
            "token-unavailable":
              "Tính năng đọc giọng nói hiện không khả dụng. Bạn vẫn có thể nhập ghi chú.",
            "connection-failed":
              "Tính năng đọc giọng nói đã bị ngắt kết nối. Bạn có thể thử lại hoặc nhập ghi chú.",
            "not-supported":
              "Trình duyệt này không hỗ trợ đọc bằng micrô. Bạn vẫn có thể nhập ghi chú.",
          },
        },
      },
      toasts: {
        saved: "Đã lưu nhật ký thành công.",
        saveError: "Không thể lưu nhật ký. Vui lòng thử lại sau.",
        invalid: "Vui lòng kiểm tra lại các thông tin đã nhập.",
      },
    },
    trials: {
      resultsExperience: clinicalTrialResultsExperienceFallback,
      breadcrumb: "Thử nghiệm lâm sàng",
      pageTitle: "Khám phá thử nghiệm lâm sàng",
      pageDescriptionTemplate:
        "Chúng tôi kết hợp đề xuất thông minh từ Polaris với khả năng nghiên cứu chuyên sâu để tìm ra những cơ hội tốt nhất cho bạn. Hãy cùng xem xét, lọc kết quả và tạo bản tóm tắt để thảo luận cùng bác sĩ.",
      matching: {
        title: "Tìm kiếm thử nghiệm phù hợp",
        statusLabels: {
          pending: "Đang chờ",
          queued: "Trong hàng đợi",
          processing: "Đang xử lý",
          completed: "Hoàn tất",
          failed: "Thất bại",
          idle: "Sẵn sàng",
        },
        descriptions: {
          recently: "gần đây",
          completed: "Lần tìm kiếm gần nhất hoàn tất {time}.",
          failed: "Lần thử gần nhất ({time}) gặp sự cố.",
          failedWithError: "Lần thử gần nhất ({time}) gặp sự cố: {error}",
          processing:
            "Hệ thống đang rà soát hàng ngàn thử nghiệm để tìm ra những lựa chọn tốt nhất — quá trình này có thể mất vài phút.",
          queued: "Yêu cầu tìm kiếm của bạn đang trong hàng đợi xử lý.",
          idle: "Hãy bắt đầu tìm kiếm để khám phá các thử nghiệm lâm sàng tiềm năng dành riêng cho bạn.",
        },
        matches: {
          singular: "Tìm thấy {count} thử nghiệm phù hợp từ lần chạy gần nhất.",
          plural: "Tìm thấy {count} thử nghiệm phù hợp từ lần chạy gần nhất.",
          none: "Chưa tìm thấy thử nghiệm phù hợp nào.",
        },
        updatedLabel: "Cập nhật {time}",
        assessment: {
          label: "Phạm vi đánh giá",
          descriptionTemplate:
            "Chúng tôi sẽ đánh giá kỹ lưỡng {limit} thử nghiệm tiềm năng nhất (tối đa {max}). {hint}",
          selectAria: "Chọn phạm vi đánh giá",
          placeholder: "Chọn phạm vi",
          optionTemplate: "Top {count} thử nghiệm",
          hints: {
            fastest: "Nhanh nhất (~15 giây).",
            balanced: "Cân bằng (~30-45 giây).",
            deeper: "Chi tiết hơn (~1 phút).",
            thorough: "Toàn diện (~2+ phút).",
          },
        },
        buttons: {
          running: "Đang tìm kiếm…",
          rerun: "Tìm kiếm lại",
          start: "Bắt đầu tìm kiếm",
        },
        advancedSearch: {
          toggleSimple: "Đơn giản",
          toggleAdvanced: "Nâng cao",
          title: "Tìm kiếm nâng cao",
          fields: {
            conditionLabel: "Tình trạng",
            conditionPlaceholder: "vd: u hắc tố di căn",
            locationLabel: "Địa điểm",
            locationPlaceholder: "Thành phố/Tỉnh/Quốc gia",
            biomarkersLabel: "Dấu ấn sinh học",
            biomarkersPlaceholder: "vd: PD-L1 dương tính, TMB cao, MSI-H",
            mutationsLabel: "Đột biến",
            mutationsPlaceholder: "vd: KRAS G12C, BRAF V600E",
            keywordsLabel: "Từ khóa",
            keywordsPlaceholder:
              "Thuật ngữ bổ sung, từ đồng nghĩa, thông tin giai đoạn…",
            commaSeparatedHint: "Giá trị ngăn cách bằng dấu phẩy",
          },
          therapyFocus: {
            label: "Trọng tâm điều trị",
            placeholder: "Tự động",
            autoRecommended: "Tự động (Khuyến nghị)",
            targeted: "Liệu pháp nhắm trúng đích",
            immunotherapy: "Liệu pháp miễn dịch",
            cell: "Liệu pháp tế bào",
          },
          strictLocation: {
            ariaLabel: "Địa điểm nghiêm ngặt",
            label: "Khớp địa điểm nghiêm ngặt",
          },
        },
        progressLabel: "Tiến độ ghép cặp",
        paymentRequiredToast:
          "Vui lòng nạp thêm tín dụng để thực hiện tìm kiếm và đánh giá thử nghiệm.",
      },
      empty: {
        title: "Đang tìm kiếm cơ hội mới",
        description:
          "Ngay khi Polaris hoàn tất phân tích hồ sơ sức khỏe của bạn, các thử nghiệm lâm sàng phù hợp nhất sẽ xuất hiện tại đây.",
        ctaLabel: "Quay lại tài liệu",
      },
      wizard: {
        eligibility: {
          title: "Đánh giá mức độ phù hợp",
          description:
            "Xem xét kỹ các lựa chọn hàng đầu và kiểm tra mức độ phù hợp với tình trạng sức khỏe hiện tại của bạn.",
        },
        filters: {
          title: "Lọc & Chọn lọc",
          description:
            "Sử dụng bộ lọc về địa điểm, giai đoạn thử nghiệm để thu hẹp danh sách kết quả.",
        },
        share: {
          title: "Chia sẻ tóm tắt",
          description:
            "Tạo bản tóm tắt ngắn gọn để chia sẻ với bác sĩ hoặc người thân.",
        },
      },
      hero: {
        title: "Trình hướng dẫn khám phá thử nghiệm",
        descriptionTemplate:
          "{name}, các kết quả này xếp thử nghiệm theo mức độ liên quan ước tính. Hãy xem lý do xếp hạng và các tiêu chí chưa rõ cùng đội ngũ chăm sóc.",
      },
      eligibility: {
        headerTitle: "Thử nghiệm xếp theo mức độ liên quan",
        headerDescriptionTemplate:
          "Polaris đã phân tích {total} thử nghiệm và xếp hạng bằng thông tin hồ sơ sức khỏe hiện có.",
        continueToFilters: "Tiếp tục: Bộ lọc",
        labels: {
          location: "Địa điểm",
          score: "Điểm liên quan theo phương pháp ước tính",
          matchedCriteria: "Thông tin hồ sơ đã xem xét",
          noCriteria: "Không có tiêu chí cụ thể",
          nextSteps: "Tiêu chí chưa rõ hoặc thông tin còn thiếu",
          nothingOutstanding:
            "Không ghi nhận tiêu chí chưa rõ; điều kiện tham gia vẫn chưa được xác nhận",
          matchedOn: "Khớp lúc {time}",
        },
        infoTitle: "Polaris không quyết định điều kiện tham gia thử nghiệm",
        infoDescription:
          "Điểm liên quan là phương pháp ước tính để xếp hạng thử nghiệm từ thông tin hiện có, không phải xác suất đủ điều kiện. Chỉ cơ sở thử nghiệm cùng bác sĩ của bạn mới có thể xác nhận sau khi xem toàn bộ tiêu chí nhận và loại trừ.",
        badge: {
          recommendation: "Gợi ý từ Polaris",
          research: "Nghiên cứu chuyên sâu",
        },
        statusUnknown: "Trạng thái chưa rõ",
      },
      csvHeaders: {
        nctId: "ID NCT",
        title: "Tiêu đề",
        phase: "Giai đoạn",
        location: "Địa điểm",
        decision: "Quyết định",
        rationale: "Lý do",
        score: "Điểm số",
      },
      filterBar: {
        country: "Quốc gia",
        decision: "Quyết định",
        phase: "Giai đoạn",
        exportSelected: "Xuất ({count})",
        exportCsv: "Xuất CSV",
        exportPdf: "Xuất PDF",
        copySelected: "Sao chép ({count} mục)",
        showingTemplate: "{count} thử nghiệm lâm sàng",
        all: "Tất cả",
        preparing: "Đang chuẩn bị…",
      },
      grouping: {
        targeted: "Liệu pháp nhắm trúng đích",
        immunotherapy: "Liệu pháp miễn dịch",
        cell: "Liệu pháp tế bào",
        other: "Các thử nghiệm khác",
        trialCount: "{count} thử nghiệm",
      },
      card: {
        selectAria: "Chọn {title}",
        nctPrefix: "NCT",
        score: "Điểm {score}",
        recruiting: "Đang tuyển",
        analysis: "Phân tích",
        assessNow: "Đánh giá ngay",
        assessing: "Đang đánh giá…",
        matchedCriteria: "Tiêu chí phù hợp",
        missingInfo: "Thông tin thiếu",
        moreTemplate: "+{count} khác",
      },
      actions: {
        shareSummaryError:
          "Vui lòng chọn ít nhất một thử nghiệm để tạo tóm tắt.",
        shareSummaryMismatch:
          "Các thử nghiệm đã chọn không còn khả dụng. Vui lòng làm mới trang và thử lại.",
        shareSummaryBuildError: "Không thể tạo bản tóm tắt. Vui lòng thử lại.",
        insufficientData:
          "Cần có ít nhất một tài liệu hoặc tự báo cáo để chạy đối sánh thử nghiệm lâm sàng.",
        cloudflareError: "Môi trường Cloudflare không khả dụng.",
        startMatchingError:
          "Không thể bắt đầu tìm kiếm thử nghiệm. Vui lòng thử lại.",
        trialIdRequired: "Cần có ID thử nghiệm",
        nctIdRequired: "Cần có ID NCT",
        trialNotFound: "Không tìm thấy thử nghiệm",
        assessError: "Không thể đánh giá thử nghiệm. Vui lòng thử lại.",
        unsupportedAction: "Hành động không được hỗ trợ.",
      },
      shareSummary: {
        titleTemplate: "Danh sách rút gọn thử nghiệm lâm sàng cho {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Điểm liên quan theo phương pháp ước tính {score}/100",
        statusTemplate: "Trạng thái: {status}.",
        locationTemplate: "Địa điểm: {location}.",
        sponsorTemplate: "Nhà tài trợ: {sponsor}.",
        matchedTemplate: "Thông tin hồ sơ đã xem xét: {criteria}.",
        missingTemplate: "Tiêu chí chưa rõ hoặc còn thiếu: {items}.",
        footer:
          "Polaris xếp hạng thử nghiệm bằng phương pháp ước tính; điểm không phải xác suất đủ điều kiện. Cơ sở thử nghiệm và bác sĩ của bạn phải xác nhận dựa trên toàn bộ tiêu chí.",
      },
      toasts: {
        assessmentStarted: "Đã bắt đầu đánh giá. Kết quả sẽ sớm xuất hiện.",
        matchingStarted:
          "Đã bắt đầu tìm kiếm. Kết quả sẽ được cập nhật ngay khi sẵn sàng.",
      },
      payment: {
        creditsRequiredTitle: "Cần thêm tín dụng",
        creditsRequiredDesc:
          "Bạn không đủ tín dụng để chạy tìm kiếm. Mỗi lần phân tích tốn {credits} tín dụng.",
        availableCredits: "Hiện có {count} tín dụng",
        freeRunsLeft:
          "Còn {runs} lần chạy miễn phí ({credits} tín dụng dùng thử)",
        purchaseButton: "Mua tín dụng",
      },
      filters: {
        headerTitle: "Lọc & Chọn lọc",
        subtextTemplate:
          "Đang hiển thị {shown} trên {total} kết quả. Hãy chọn những thử nghiệm bạn quan tâm để đưa vào bản tóm tắt.",
        recruitingFocus:
          "Đang ưu tiên hiển thị {count} thử nghiệm còn nhận bệnh nhân.",
        recruitingDisabled:
          "Đang hiển thị tất cả, bao gồm cả các thử nghiệm đã đóng.",
        actions: {
          selectAllFiltered: "Chọn tất cả danh sách này",
          clearSelection: "Bỏ chọn tất cả",
          continueToShare: "Tiếp tục: Chia sẻ",
        },
        groups: {
          location: "Địa điểm",
          decision: "Nhãn do mô hình tạo",
          status: "Trạng thái",
          all: "Tất cả",
          recruiting: "Đang tuyển",
          statusHint:
            'Bộ lọc "Đang tuyển" giúp bạn tập trung vào những thử nghiệm vẫn đang mở cửa đón nhận người tham gia.',
        },
        card: {
          sourceRecommendation: "Gợi ý",
          sourceResearch: "Nghiên cứu sâu",
          statusUnknown: "Trạng thái chưa rõ",
          phasePrefix: "Giai đoạn {phase}",
          remote: "Từ xa",
          scoreLabel: "{score} điểm",
          lastAssessed: "Đánh giá lúc {time}",
          origin: "Nguồn: {origin}",
          includeInSummary: "Thêm vào tóm tắt",
          selected: "Đã chọn",
          addToSummary: "Thêm vào tóm tắt",
        },
        empty:
          "Không tìm thấy thử nghiệm nào với bộ lọc này. Hãy thử nới rộng tiêu chí tìm kiếm.",
      },
      share: {
        headerTitle: "Tóm tắt chia sẻ",
        headerDescription:
          "Chọn các thử nghiệm nổi bật nhất để tạo một bản tóm tắt ngắn gọn, dễ dàng gửi cho bác sĩ hoặc người thân.",
        actions: {
          back: "Quay lại",
          preparing: "Đang tạo bản tóm tắt…",
          copySummary: "Sao chép tóm tắt ({count})",
        },
        info: {
          title: "Vì sao bản tóm tắt này hữu ích?",
          description:
            "Bản tóm tắt này chắt lọc những thông tin quan trọng nhất: điểm nổi bật của thử nghiệm, lý do bạn phù hợp và các chi tiết cần thiết để bác sĩ có thể đánh giá nhanh chóng. Bạn cũng có thể nhờ Trợ lý Polaris giải thích thêm về các bước tiếp theo dựa trên bản tóm tắt này.",
          openAssistant: "Hỏi Trợ lý Polaris",
        },
        selectedTrials: "Thử nghiệm đã chọn",
        adjustFilters: "Điều chỉnh bộ lọc để tìm thêm thử nghiệm khác.",
        summaryPreview: "Xem trước nội dung",
        readyBadge: "Sẵn sàng chia sẻ",
        placeholder:
          "Hãy chọn ít nhất một thử nghiệm và nhấn “Sao chép tóm tắt” để tạo nội dung.",
        toasts: {
          copied: "Đã sao chép nội dung tóm tắt.",
          readyTitle: "Tóm tắt đã sẵn sàng",
          readyDescription:
            "Bạn có thể sao chép thủ công từ khung xem trước bên dưới.",
          selectAtLeastOne: "Vui lòng chọn ít nhất một thử nghiệm.",
        },
      },
      detailModal: {
        title: "Chi tiết thử nghiệm",
        viewOnCtGov: "Xem gốc trên ClinicalTrials.gov",
        close: "Đóng",
        sections: {
          overview: "Tổng quan",
          eligibility: "Đánh giá phù hợp",
          criteria: "Tiêu chí chi tiết",
          missingInfo: "Thông tin cần bổ sung",
          whyFit: "Lý do phù hợp",
          doubleCheck: "Cần lưu ý",
          participation: "Thông tin tham gia",
          nextSteps: "Bước tiếp theo",
        },
        labels: {
          nctId: "Mã NCT",
          title: "Tên thử nghiệm",
          status: "Trạng thái",
          phase: "Giai đoạn",
          location: "Địa điểm",
          sponsor: "Nhà tài trợ",
          decision: "Nhãn do mô hình tạo",
          rationale: "Phân tích",
          matchLevel: "Mức độ phù hợp",
          score: "Điểm số",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Khớp lúc",
          source: "Nguồn",
          origin: "Cơ sở ghép",
          none: "Không có",
          notSpecified: "Chưa xác định",
          matchedCriteria: "Tiêu chí đã khớp",
          therapyFocus: "Hướng điều trị",
          therapyFocusUnknown: "Chưa rõ hướng điều trị",
          needsClarification: "Cần làm rõ thêm",
          matchStrength: "Độ mạnh của kết quả",
          matchedUnknown: "Chưa rõ thời gian khớp",
          criteriaMet: "Đạt",
          criteriaNotMet: "Không đạt",
          criteriaUnclear: "Chưa rõ",
          registryUpdated: "Cập nhật sổ đăng ký {date}",
          scoreBreakdown: "Chi tiết điểm",
        },
        summary: {
          title: "Tóm tắt nhanh",
          description: "Những điểm chính cần trao đổi với bác sĩ.",
        },
        buttons: {
          rerun: "Đánh giá lại",
          assessing: "Đang đánh giá…",
        },
        notes: {
          safety:
            "Thông tin này mang tính chất tham khảo. Việc xác nhận đủ điều kiện tham gia cần được thực hiện bởi đội ngũ y tế chuyên trách.",
          focus:
            "Chúng tôi ưu tiên tìm kiếm các liệu pháp tiên tiến như nhắm trúng đích, miễn dịch hay tế bào. Hãy cập nhật hồ sơ thường xuyên để có kết quả chính xác nhất.",
        },
        fallbacks: {
          rationale:
            "Phân tích chi tiết sẽ hiển thị tại đây sau khi quá trình đánh giá hoàn tất.",
          noMissing:
            "Hồ sơ của bạn có vẻ đã đầy đủ. Hãy nhờ bác sĩ xác nhận bước cuối cùng.",
        },
        therapyFocus: {
          targeted: "Ưu tiên liệu pháp Nhắm trúng đích",
          immunotherapy: "Ưu tiên liệu pháp Miễn dịch",
          cell: "Ưu tiên liệu pháp Tế bào",
        },
      },
      mobileSummary: {
        text: "Đối chiếu nâng cao chẩn đoán và tiền sử bệnh của bạn với các thử nghiệm lâm sàng đang tuyển.",
        nextStep: "Bắt đầu đối chiếu",
      },
      printHeader: {
        title: "Báo cáo thử nghiệm lâm sàng Polaris",
        subtitle: "Danh sách thử nghiệm được chọn lọc",
      },
    },
    guidelines: {
      versionTemplate: "Phiên bản {version}",
      versionWithDateTemplate: "Phiên bản {version} ({date})",
      markdown: {
        executiveSummary: "Tóm tắt tổng quan",
        diagnosis: "Chẩn đoán",
        oneLineSummary: "Tóm tắt ngắn gọn",
        tnmStaging: "Phân loại TNM",
        molecularProfile: "Hồ sơ phân tử",
        criticalDataGaps: "Khoảng trống dữ liệu quan trọng",
        treatmentStrategy: "Chiến lược điều trị",
        treatmentPaths: "Lộ trình điều trị",
        suggestedTimeline: "Lịch trình đề xuất",
        clinicalTrialKeywords: "Từ khóa thử nghiệm lâm sàng",
        toxicitySafety: "Quản lý độc tính & an toàn",
        sideEffectMatrix: "Ma trận tác dụng phụ",
        prehabilitationPlan: "Kế hoạch chuẩn bị trước điều trị",
        holisticCare: "Chăm sóc toàn diện",
        nutritionStrategy: "Chiến lược dinh dưỡng",
        supplementInteractions: "Tương tác với thực phẩm bổ sung",
        psychosocial: "Hỗ trợ tâm lý xã hội",
        labels: {
          tumor: "Khối u",
          nodes: "Hạch",
          metastasis: "Di căn",
          clinicalStage: "Giai đoạn lâm sàng",
          stageExplanation: "Giải thích giai đoạn",
          visualImplication: "Ý nghĩa hình ảnh",
          prognosticImplication: "Ý nghĩa tiên lượng",
          urgency: "Mức độ khẩn cấp",
          mechanism: "Cơ chế",
          protocol: "Phác đồ",
          contraindications: "Cảnh báo chống chỉ định",
          estimatedDuration: "Thời gian ước tính",
          description: "Mô tả",
          phase: "Giai đoạn",
          keywords: "Từ khóa",
          acute: "Cấp tính",
          cumulative: "Tích lũy",
          longTerm: "Dài hạn",
          timing: "Thời điểm",
          rationale: "Cơ sở lý luận",
          dietaryApproach: "Phương pháp dinh dưỡng",
          recommendations: "Khuyến nghị",
          biomarker: "Chỉ số sinh học",
          result: "Kết quả",
          type: "Loại",
          significance: "Ý nghĩa",
          interaction: "Tương tác",
          missingTest: "Xét nghiệm còn thiếu",
          heritableRiskAnalysis: "Phân tích nguy cơ di truyền",
          familialPattern: "Mẫu gia đình",
          caregiverGuidance: "Hướng dẫn cho người chăm sóc",
          context: "Ngữ cảnh",
          doctorDiscussionGuide: "Hướng dẫn trao đổi với bác sĩ",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "Tóm tắt chẩn đoán",
          },
          tnm: {
            title: "Phân tích sâu giai đoạn TNM",
            tumor: "T - Khối u",
            visualImplication: "Ý nghĩa trực quan:",
            nodes: "N - Hạch bạch huyết",
            prognosticImplication: "Ý nghĩa tiên lượng:",
            metastasis: "M - Di căn",
            clinicalStage: "Nhóm giai đoạn lâm sàng",
            notAvailable: "Không có thông tin giai đoạn TNM",
            notAvailableDesc:
              "Không tìm thấy chi tiết giai đoạn trong hồ sơ y tế của bạn. Vui lòng trao đổi với bác sĩ ung bướu để có đầy đủ thông tin về giai đoạn bệnh.",
          },
          molecular: {
            title: 'Hồ sơ phân tử & sinh học ("Dấu vân tay")',
            understanding: "Hiểu về biomarker:",
            prognosticLabel: "Dấu ấn tiên lượng:",
            prognosticDesc: "Cho biết mức độ ác tính của bệnh",
            predictiveLabel: "Dấu ấn dự đoán:",
            predictiveDesc: "Cho biết thuốc nào sẽ hiệu quả nhất",
            bothLabel: "Cả hai:",
            bothDesc: "Dấu ấn có giá trị vừa tiên lượng vừa dự đoán",
          },
          gaps: {
            title: "Khoảng trống dữ liệu quan trọng (Cần hành động)",
            nextSteps: "Bước tiếp theo:",
            requestTests:
              "Hãy yêu cầu các xét nghiệm này ngay với bác sĩ ung bướu. Đây là những xét nghiệm được khuyến nghị trong hướng dẫn NCCN để lập kế hoạch điều trị tối ưu.",
          },
        },
        doctorQuestions: {
          title: "Hướng dẫn trao đổi với bác sĩ",
          howToUse: {
            title: "Cách sử dụng hướng dẫn này:",
            description:
              "Những câu hỏi này được cá nhân hóa theo tình huống y tế của bạn và nhằm giúp cuộc trao đổi với bác sĩ ung bướu hiệu quả hơn. Bạn có thể sao chép vào ghi chú hoặc in trang này để mang theo khi đi khám.",
          },
          copyAll: "Sao chép tất cả câu hỏi",
          critical: {
            title: "Câu hỏi then chốt",
            description:
              "Những câu hỏi này liên quan đến các vấn đề cấp bách hoặc rất quan trọng trong chăm sóc và nên được thảo luận sớm nhất có thể.",
          },
          important: {
            title: "Câu hỏi quan trọng",
            description:
              "Những câu hỏi này giúp làm rõ các quyết định điều trị quan trọng và tối ưu hóa kế hoạch chăm sóc.",
          },
          helpful: {
            title: "Câu hỏi hữu ích",
            description:
              "Những câu hỏi này có thể cung cấp thêm góc nhìn và giúp bạn hiểu rõ hơn về bệnh và điều trị.",
          },
          noQuestions:
            "Không xác định được câu hỏi cụ thể. Vui lòng thảo luận kế hoạch điều trị và mọi lo lắng với bác sĩ ung bướu.",
          whyMatters: "Vì sao quan trọng:",
          copied: "Đã sao chép!",
          copy: "Sao chép",
          toasts: {
            questionCopied: "Đã sao chép câu hỏi vào bộ nhớ tạm",
            allCopied: "Đã sao chép tất cả câu hỏi vào bộ nhớ tạm",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Tuân thủ",
            partiallyCompliant: "Tuân thủ một phần",
            needsOptimization: "Cần tối ưu",
            criticalGaps: "Khoảng trống nghiêm trọng",
          },
          overallAssessment: {
            title: "Đánh giá tổng quan",
            statusLabel: "Tình trạng tuân thủ NCCN:",
            scoreLabel: "Điểm tuân thủ:",
            scoreVisualization: "Hiển thị điểm:",
          },
          summary: {
            title: "Tóm tắt điều hành",
          },
          insights: {
            title: "Nội dung báo cáo",
            diagnosis: {
              title: "Chẩn đoán chính xác",
              description:
                "Giai đoạn TNM, hồ sơ phân tử và các khoảng trống dữ liệu",
            },
            treatment: {
              title: "Chiến lược điều trị",
              description:
                "Lựa chọn dựa trên bằng chứng, lộ trình và thử nghiệm lâm sàng",
            },
            toxicity: {
              title: "Quản lý độc tính",
              description:
                "Hồ sơ tác dụng phụ và các bước chuẩn bị trước điều trị",
            },
            holistic: {
              title: "Chăm sóc toàn diện",
              description:
                "Chiến lược dinh dưỡng, tương tác thực phẩm bổ sung và yếu tố gia đình",
            },
            questions: {
              title: "Câu hỏi cho bác sĩ",
              description: "Các câu hỏi được ưu tiên theo tình huống của bạn",
            },
            trials: {
              title: "Thử nghiệm lâm sàng",
              keyword: "từ khóa khớp thử nghiệm lâm sàng",
              keywordSingular: "từ khóa khớp thử nghiệm lâm sàng",
              keywordPlural: "từ khóa khớp thử nghiệm lâm sàng",
              identified: "được xác định",
            },
          },
          disclaimer: {
            title: "📋 Báo cáo này nhằm giúp bạn chủ động hơn",
            description:
              "Phân tích toàn diện này nhằm giúp bạn hiểu sâu về chẩn đoán và lựa chọn điều trị. Đây không phải là sự thay thế cho tư vấn y khoa chuyên nghiệp. Hãy luôn trao đổi nội dung báo cáo này với đội ngũ ung bướu trước khi đưa ra quyết định điều trị.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Có khả năng gia đình (di truyền)",
            possiblyFamilial: "Có thể liên quan gia đình",
            likelySporadic: "Có khả năng lẻ tẻ (không di truyền)",
          },
          nutritional: {
            title: "Dinh dưỡng chính xác",
            dietaryApproach: "Chiến lược ăn uống:",
            specificRecommendations: "Khuyến nghị cụ thể:",
            supplementInteractions: "Tương tác thực phẩm bổ sung:",
            important: "Quan trọng:",
            supplementWarning:
              "Một số thực phẩm bổ sung có thể ảnh hưởng đến điều trị. Hãy xem danh sách này với bác sĩ ung bướu trước khi dùng bất kỳ thực phẩm bổ sung, thảo dược hoặc vitamin nào.",
            notAvailable: "Không có thông tin về chiến lược dinh dưỡng",
            table: {
              supplement: "Thực phẩm bổ sung",
              interaction: "Tương tác",
              recommendation: "Khuyến nghị",
            },
          },
          psychosocial: {
            title: "Yếu tố tâm lý-xã hội & gia đình",
            heritableRisk: "Phân tích nguy cơ di truyền:",
            geneticCounseling: "Khuyến nghị tư vấn di truyền:",
            geneticCounselingDesc:
              "Dựa trên phân tích, bạn có thể hưởng lợi từ tư vấn và xét nghiệm di truyền. Điều này giúp xác định các hội chứng ung thư di truyền (như Lynch hoặc đột biến BRCA) có thể ảnh hưởng đến quyết định điều trị và khuyến nghị tầm soát cho người thân.",
            caregiver: "Dành cho Nhóm người chăm sóc của bạn:",
          },
        },
        toxicity: {
          matrix: {
            title: "Ma trận tác dụng phụ cá nhân hóa",
            understanding: "Hiểu về tác dụng phụ:",
            acuteLabel: "Cấp tính/Ngay lập tức:",
            acuteDesc:
              "Tác dụng phụ xảy ra trong hoặc ngay sau điều trị (ví dụ: buồn nôn, phản ứng truyền dịch)",
            cumulativeLabel: "Tích lũy:",
            cumulativeDesc:
              "Tác dụng phụ nặng dần hoặc tích lũy theo thời gian khi dùng lặp lại (ví dụ: bệnh lý thần kinh, mệt mỏi, thiếu máu)",
            longTermLabel: "Dài hạn/Tiềm ẩn:",
            longTermDesc:
              "Tác dụng phụ có thể xuất hiện sau nhiều tháng hoặc nhiều năm (ví dụ: độc tính tim, ung thư thứ phát)",
            importantNote: "Lưu ý quan trọng:",
            importantNoteDesc:
              "Các tác dụng phụ này được gắn với các thuốc cụ thể trong kế hoạch điều trị đề xuất. Không phải ai cũng gặp tất cả tác dụng phụ. Đội ngũ y tế sẽ theo dõi sát và cung cấp chăm sóc hỗ trợ để xử trí các tác dụng phụ xảy ra.",
          },
          prehab: {
            title: "Kế hoạch chuẩn bị trước điều trị",
            preparing: "Chuẩn bị cho điều trị:",
            preparingDesc:
              "Những việc này nên thực hiện trước khi bắt đầu điều trị để giảm rủi ro và tối ưu sự sẵn sàng của cơ thể. Hãy trao đổi từng mục với đội ngũ chăm sóc.",
            notAvailable:
              "Hiện chưa xác định được khuyến nghị chuẩn bị trước điều trị cụ thể.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Cây quyết định điều trị",
            understanding: "Hiểu các hướng điều trị:",
            understandingDesc:
              "Hướng dẫn NCCN đưa ra nhiều cách tiếp cận điều trị. Mỗi nhánh bên dưới đại diện cho một chiến lược hợp lệ với các cân nhắc khác nhau. Hãy trao đổi với bác sĩ ung bướu về nhánh phù hợp nhất với tình huống của bạn.",
            notAvailable:
              "Không có cây quyết định điều trị. Vui lòng trao đổi lựa chọn điều trị với bác sĩ ung bướu.",
          },
          timeline: {
            title: "Lộ trình điều trị",
            phases: "Các giai đoạn điều trị:",
            phasesDesc:
              "Lộ trình này cho thấy trình tự chăm sóc dự kiến và thời lượng ước tính cho từng giai đoạn. Thời gian thực tế có thể thay đổi tùy đáp ứng điều trị và tác dụng phụ.",
            notAvailable: "Không có lộ trình điều trị",
          },
          trials: {
            title: "Khớp thử nghiệm lâm sàng",
            howToFind: "Cách tìm thử nghiệm phù hợp:",
            howToFindDescPrefix: "Dùng các từ khóa này để tìm trên ",
            howToFindDescSuffix:
              "hoặc hỏi bác sĩ ung bướu về các thử nghiệm phù hợp với đột biến cụ thể của bạn.",
            keywords: "Từ khóa tìm kiếm:",
          },
        },
        utils: {
          priority: {
            critical: "Then chốt",
            important: "Quan trọng",
            helpful: "Hữu ích",
            unknown: "Ưu tiên không rõ",
          },
          urgency: {
            immediate: "Ngay lập tức",
            high: "Cao",
            moderate: "Trung bình",
            unknown: "Mức độ khẩn cấp không rõ",
          },
          markerType: {
            prognostic: "Tiên lượng",
            predictive: "Dự đoán",
            both: "Cả hai",
            unknown: "Dấu ấn không rõ",
          },
          biomarkerTable: {
            empty: "Không xác định được dấu ấn phân tử",
            biomarker: "Tên chỉ số",
            result: "Kết quả",
            significance: "Ý nghĩa lâm sàng",
          },
          timeline: {
            notAvailable: "Không có lộ trình điều trị",
          },
          treatmentPath: {
            protocol: "Phác đồ:",
            mechanism: "Cơ chế:",
            evidence: "Mức độ bằng chứng:",
            contraindications: "Cảnh báo chống chỉ định",
          },
          sideEffectMatrix: {
            empty: "Không có thông tin tác dụng phụ",
            drug: "Thuốc",
            acute: "Cấp tính (ngay)",
            cumulative: "Tích lũy (theo thời gian)",
            longTerm: "Dài hạn/Tiềm ẩn",
          },
          prehab: {
            empty: "Không có khuyến nghị chuẩn bị trước điều trị",
            timing: "Thời điểm:",
          },
        },
      },
      common: {
        unknown: "không rõ",
      },
      breadcrumb: "Phác đồ điều trị",
      pageTitle: "Phân tích phác đồ chuẩn",
      pageDescription:
        "Polaris so sánh kế hoạch điều trị hiện tại của bạn với các chuẩn mực y khoa uy tín (như NCCN) để đưa ra bức tranh tổng thể. Điều này giúp bạn hiểu rõ mình đang đi đúng hướng đến đâu và cần thảo luận thêm điều gì với bác sĩ.",
      empty: {
        title: "Sẵn sàng phân tích phác đồ",
        description:
          "Khi bạn cập nhật thêm hồ sơ sức khỏe, Polaris sẽ tự động đối chiếu quá trình điều trị của bạn với các phác đồ chuẩn và hiển thị mức độ tương đồng.",
        cta: "Tải lên tài liệu",
      },
      header: {
        badgePending: "đang chờ phân tích",
        updated: "Cập nhật {time}",
        ringAverageLabel: "Mức độ phù hợp trung bình",
        ringAverageCaption: "Điểm trung bình: {avg}/100",
        aligned: "phù hợp",
        partial: "một phần",
        needsAttention: "cần lưu ý",
      },
      howItWorks: {
        title: "Cơ chế phân tích",
        description:
          "Chúng tôi phân tích tỉ mỉ các liệu pháp, chỉ số sinh học và kế hoạch theo dõi của bạn, sau đó đối chiếu với lộ trình chuẩn. Kết quả sẽ chỉ ra những điểm bạn đang làm tốt, những phần cần bổ sung và những câu hỏi quan trọng để trao đổi với bác sĩ.",
        badges: {
          nccn: "Chuẩn NCCN",
          sourced: "Dựa trên hồ sơ thật",
          readyToShare: "Sẵn sàng chia sẻ",
        },
        actions: {
          askAssistant: "Hỏi Trợ lý Polaris",
          askAssistantToastTitle: "Trợ lý đã sẵn sàng",
          askAssistantToastDesc:
            "Bạn có thể yêu cầu trợ lý giải thích sâu hơn về bất kỳ phần nào của phác đồ.",
          reviewDocuments: "Xem tài liệu gốc",
          restart: "Phân tích lại",
          restartPending: "Đang phân tích lại…",
          restartToastTitle: "Đã yêu cầu phân tích lại",
          restartToastDescription:
            "Hệ thống đang xây dựng lại bảng điểm. Vui lòng đợi trong giây lát.",
          restartToastErrorTitle: "Phân tích lại thất bại",
          restartToastErrorDescription: "Có lỗi xảy ra. Vui lòng thử lại sau.",
          analyzeToastTitle: "Đã bắt đầu phân tích diễn giải hướng dẫn",
          analyzeToastDescription:
            "Đang xây dựng lại đánh giá tuân thủ NCCN. Vui lòng làm mới sau ít phút để xem kết quả.",
          analyzeToastErrorTitle: "Không thể bắt đầu phân tích",
          analyzeToastErrorDescription: "Vui lòng thử lại hoặc liên hệ hỗ trợ.",
        },
      },
      card: {
        alignmentLabel: "Mức độ phù hợp",
        updated: "Cập nhật {time}",
        sections: {
          summary: "Tổng quan",
          recommendations: "Khuyến nghị",
          gaps: "Điểm cần lưu ý",
          education: "Thông tin thêm",
        },
        statusPending: "đang chờ xử lý",
        status: {
          analysisFailed: "Phân tích thất bại",
          initializing: "Đang khởi tạo…",
          loadingContext: "Đang tải dữ liệu bệnh nhân…",
          analyzingCompliance: "Đang phân tích độ phù hợp với phác đồ…",
          pending: "Đang chờ xử lý…",
        },
        alignmentScore: "Điểm phù hợp: {score} / 100",
        noSummary: "Không có bản tóm tắt.",
      },
      selection: {
        step1Title: "Bước 1: Chọn phác đồ",
        step1Description:
          "Chọn một hướng dẫn lâm sàng NCCN để phân tích kế hoạch chăm sóc của bạn.",
        getSuggestions: "Nhận gợi ý từ AI",
        getSuggestionsLoading: "Đang lấy gợi ý từ AI…",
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
        runAnalysisLoading: "Đang bắt đầu phân tích…",
        dialog: {
          title: "Phác đồ được AI gợi ý",
          description: "Dựa trên tài liệu y khoa và hồ sơ sức khỏe của bạn",
          analyzing: "Đang phân tích dữ liệu sức khỏe của bạn…",
          errorHint:
            "Hãy tải lên tài liệu y khoa hoặc đợi xử lý xong rồi thử lại.",
          confidenceLabel: "Độ tin cậy:",
          select: "Chọn",
          cancel: "Hủy",
          browseAll: "Xem tất cả phác đồ",
          emptyLoading: "Đang tạo gợi ý từ AI…",
          emptyNoSuggestions:
            "Chưa có gợi ý nào. Vui lòng tải lên tài liệu y khoa trước.",
          paymentRequiredToast:
            "Nạp thêm tín dụng để tiếp tục sử dụng gợi ý AI.",
          paymentRequiredMessage: "Bạn cần có tín dụng để nhận gợi ý AI.",
          snapshotMissingError:
            "Chúng tôi chưa tìm thấy tài liệu nào đã được xử lý. Vui lòng tải lên hồ sơ y tế và đợi hoàn tất xử lý.",
          genericError: "Không thể lấy gợi ý từ AI. Vui lòng thử lại.",
        },
        toasts: {
          guidelineSelectedTemplate: "Đã chọn: {guideline}",
        },
        languageMismatch: {
          title:
            "Ngôn ngữ phân tích trước đây không còn khớp với tài khoản của bạn",
          description:
            "Ngôn ngữ tài khoản là nguồn sự thật duy nhất. Một số phân tích/tác vụ hướng dẫn cũ được tạo bằng ngôn ngữ khác nên bị ẩn tại đây.",
          regenerateButton: "Tạo lại theo ngôn ngữ tài khoản",
          selectHint:
            "Chọn hướng dẫn, rồi chạy phân tích mới để làm mới kết quả theo ngôn ngữ tài khoản hiện tại của bạn.",
        },
        creditsRequired: {
          title: "Yêu cầu tín dụng",
          descriptionTemplate:
            "Bạn không đủ tín dụng để chạy phân tích này. Mỗi lần phân tích tốn {credits} tín dụng.",
          button: "Mua tín dụng",
        },
        allGuidelines: {
          title: "Tất cả phác đồ NCCN",
          description: "Chọn phác đồ phù hợp nhất với tình trạng của bạn",
        },
      },
      analysis: {
        inProgressTitle: "Đang phân tích",
        inProgressDescriptionFallback: "Đang xử lý phân tích phác đồ của bạn…",
        reportTitle: "Báo cáo chiến lược 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "Không phải lời khuyên y khoa",
          disclaimerDescription:
            "Chỉ dùng để tham khảo. Có thể không đầy đủ nếu thiếu hồ sơ và không thể thay thế chăm sóc y tế.",
          summaryTitle: "Bản này nói gì",
          summaryDescription: "Tổng quan ngắn dựa trên hồ sơ bạn đã tải lên.",
          nextStepsTitle: "Nên làm gì tiếp theo",
          nextStepsDescription:
            "Một vài điểm để thảo luận giúp bạn chuẩn bị cho lần khám tiếp theo.",
          nextStepsBringToVisit:
            "Mang nội dung này đến lần khám tiếp theo và xem cùng bác sĩ của bạn.",
          nextStepsUseQuestions:
            "Dùng các câu hỏi bên dưới để dẫn dắt cuộc trò chuyện.",
          missingInfoTitle: "Thông tin thiếu có thể quan trọng",
          missingInfoNone:
            "Không có xét nghiệm thiếu nào được đánh dấu trong báo cáo này.",
          openClinicalDetails: "Mở chi tiết lâm sàng",
          showClinicalDetails: "Hiện chi tiết lâm sàng",
          hideClinicalDetails: "Ẩn chi tiết lâm sàng",
          clinicalDetailsTitle: "Chi tiết lâm sàng (tùy chọn)",
          clinicalDetailsDescription:
            "Các phần chi tiết bạn có thể xem cùng đội ngũ chăm sóc.",
          questionsTitle: "Câu hỏi để hỏi bác sĩ",
          questionsDescription: "Các câu hỏi nổi bật rút ra từ báo cáo này.",
          questionsEmpty:
            "Không tạo được câu hỏi cụ thể. Hãy thêm hồ sơ và thử lại, hoặc hỏi bác sĩ của bạn nên tập trung vào điều gì tiếp theo.",
          viewAllQuestions: "Xem tất cả câu hỏi",
        },
        actions: {
          copyFullReport: "Sao chép toàn bộ báo cáo",
          printReport: "In báo cáo",
        },
        toasts: {
          copied: "Đã sao chép báo cáo vào bảng tạm.",
          copyFailed: "Không thể sao chép báo cáo.",
        },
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
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "Thường mất khoảng 30-60 giây.",
        takingLonger:
          "Việc này đang mất nhiều thời gian hơn bình thường. Vui lòng đợi…",
        canLeave:
          "Vẫn đang xử lý. Bạn có thể rời khỏi trang này một cách an toàn.",
        retryAttemptTemplate: "Thử lại lần {current} / {max}",
        stages: {
          queued: {
            title: "Đang trong hàng chờ",
            description: "Phân tích của bạn sẽ bắt đầu sớm…",
          },
          preparing: {
            title: "Đang chuẩn bị",
            description: "Đang tải bối cảnh bệnh nhân và hồ sơ y tế…",
          },
          analyzing: {
            title: "Đang phân tích",
            description: "Đang so sánh kế hoạch chăm sóc với hướng dẫn NCCN…",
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
        progressAriaLabel: "Tiến trình phân tích",
      },
      printHeader: {
        title: "Báo cáo phân tích hướng dẫn điều trị Polaris",
        subtitle: "Phân tích tuân thủ hướng dẫn điều trị theo NCCN",
      },
      mobileSummary: {
        text: "Phân tích hồ sơ của bạn bằng AI so với các hướng dẫn chăm sóc tiêu chuẩn để xác định các hướng tối ưu hóa.",
        nextStep: "Chạy phân tích",
      },
      secondOpinion: {
        title: "Ý kiến thứ hai từ AI",
        form: {
          placeholder: "Bạn có câu hỏi hoặc mối quan ngại cụ thể nào không?",
          generate: "Tạo báo cáo",
          generating: "Đang tạo báo cáo…",
        },
        toasts: {
          draftedTitle: "Đã soạn báo cáo",
          draftedDescription: "Đã thêm một góc nhìn lâm sàng.",
          errorTitle: "Lỗi",
          errorDescription: "Vui lòng thử lại.",
        },
        display: {
          draftedAtTemplate: "Soạn lúc {time}",
          recently: "vừa xong",
          clinicianOverview: "Tổng quan cho bác sĩ",
          keyFindings: "Phát hiện chính",
          concerns: "Mối quan ngại",
          recommendedActions: "Hành động khuyến nghị",
          questionsForOncologist: "Câu hỏi dành cho bác sĩ ung bướu",
          promptedWithPrefix: "Câu hỏi của bạn:",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "Ý kiến thứ hai",
      metaTitle: "Ý kiến thứ hai độc lập",
      title: "Ý kiến thứ hai độc lập",
      description:
        "Yêu cầu một bản đánh giá độc lập dựa trên chuẩn NCCN để xác nhận độ chính xác của chẩn đoán, phát hiện những điểm chưa hợp lý trong điều trị và đề xuất các bước đi tiếp theo.",
      languageMismatch: {
        title:
          "Ngôn ngữ phân tích trước đây không còn khớp với tài khoản của bạn",
        description:
          "Ngôn ngữ tài khoản là nguồn sự thật duy nhất. Một số phân tích hướng dẫn/ý kiến thứ hai cũ được tạo bằng ngôn ngữ khác nên bị ẩn tại đây.",
        regenerateButton: "Đến Hướng dẫn để tạo lại",
      },
      reportActions: {
        copyFullReport: "Sao chép toàn bộ báo cáo",
        printReport: "In báo cáo",
      },
      emptyTitle: "Chưa có phân tích phác đồ",
      emptyDescription:
        "Vui lòng chạy phân tích phác đồ điều trị trước để sử dụng tính năng này.",
      section: {
        latestAnalysisTemplate: "Phân tích gần nhất lúc {time}",
        generatedTemplate: "Tạo {time}",
        unknownTime: "không rõ",
        carePlanLabel: "Kế hoạch điều trị của bạn",
        currentPlanDescription:
          "Chúng tôi tự động sử dụng bối cảnh chăm sóc mới nhất của bạn—không cần chọn phác đồ.",
        latestRecordsTitle:
          "Sử dụng hồ sơ mới nhất của bạn—không cần phân tích trước.",
        latestRecordsSubtitle: "Tự động liên kết với hồ sơ mới nhất của bạn.",
        viewDefaultQuestions: "Xem câu hỏi mặc định",
        cardTitle: "Ý kiến thứ hai độc lập",
        noReportData: "Dữ liệu báo cáo không có sẵn.",
        inProgressTitle: "Đang xử lý yêu cầu",
        inProgressDescriptionFallback:
          "Hệ thống đang tổng hợp ý kiến thứ hai cho bạn…",
        summaryHeading: "Tóm tắt phác đồ",
        defaultQuestionsHeading: "Nội dung đánh giá mặc định",
        defaultQuestionsIntro:
          "Bản đánh giá toàn diện của chúng tôi sẽ tự động phân tích các khía cạnh:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Độ tin cậy của chẩn đoán:",
            description:
              "Có thiếu sót nào trong quy trình chẩn đoán hoặc cần thực hiện thêm xét nghiệm nào không?",
          },
          treatment: {
            title: "Mức độ phù hợp của điều trị:",
            description:
              "Phác đồ hiện tại có tuân thủ đúng các hướng dẫn NCCN mới nhất và bằng chứng lâm sàng không?",
          },
          alternatives: {
            title: "Các lựa chọn thay thế:",
            description:
              "Có phương pháp điều trị nào khác hoặc thử nghiệm lâm sàng tiềm năng nào nên được cân nhắc không?",
          },
          biomarkers: {
            title: "Cơ hội từ chỉ số sinh học:",
            description:
              "Dựa trên các biomarker, có liệu pháp nhắm trúng đích hoặc y học chính xác nào phù hợp không?",
          },
          gaps: {
            title: "Các vấn đề tồn đọng:",
            description:
              "Những bước tiếp theo quan trọng nhất hoặc khoảng trống thông tin nào cần được giải quyết?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "Không phải lời khuyên y khoa",
        disclaimerDescription:
          "Chỉ dùng để tham khảo. Có thể không đầy đủ nếu thiếu hồ sơ và không thể thay thế chăm sóc y tế.",
        summaryTitle: "Bản này nói gì",
        summaryDescription: "Tổng quan ngắn dựa trên hồ sơ của bạn.",
        keyTakeawaysTitle: "Điểm chính",
        nextStepsTitle: "Nên làm gì tiếp theo",
        nextStepsDescription:
          "Một vài bước tiếp theo được gợi ý để bạn xem cùng bác sĩ.",
        actionsEmpty: "Báo cáo này không liệt kê bước tiếp theo cụ thể nào.",
        viewActionPlan: "Xem kế hoạch hành động đầy đủ",
        questionsTitle: "Câu hỏi để hỏi bác sĩ",
        questionsDescription: "Các câu hỏi nổi bật rút ra từ báo cáo này.",
        questionsEmpty:
          "Không tạo được câu hỏi cụ thể. Hãy thêm hồ sơ và thử lại, hoặc hỏi bác sĩ của bạn nên tập trung vào điều gì tiếp theo.",
        viewAllQuestions: "Xem tất cả câu hỏi",
        showClinicalDetails: "Hiện chi tiết lâm sàng",
        hideClinicalDetails: "Ẩn chi tiết lâm sàng",
        clinicalDetailsTitle: "Chi tiết lâm sàng (tùy chọn)",
        clinicalDetailsDescription:
          "Các phần chi tiết bạn có thể xem cùng đội ngũ chăm sóc.",
      },
      tabs: {
        overview: "Tổng quan",
        diagnosis: "Chẩn đoán",
        treatment: "Điều trị",
        critical: "Quan trọng",
        actions: "Hành động",
        candid: "Thẳng thắn",
      },
      report: {
        fallback: {
          executiveSummary:
            "Không thể tải đầy đủ chi tiết của ý kiến thứ hai này. Vui lòng chạy lại phân tích nếu bạn cần thông tin cập nhật.",
          diagnosticCertaintyExplanation:
            "Thông tin về mức độ chắc chắn chẩn đoán không có trong báo cáo này.",
          diagnosticQuality: "Không có ghi chú về chất lượng chẩn đoán.",
          treatmentAssessment:
            "Thiếu thông tin đánh giá điều trị trong báo cáo này.",
          alignmentWithStandards:
            "Không có thông tin về mức độ phù hợp với các tiêu chuẩn.",
          candidAssessment: "Không có đánh giá thẳng thắn.",
        },
        badges: {
          severity: {
            critical: "Nguy cấp",
            high: "Cao",
            moderate: "Trung bình",
          },
          priority: {
            critical: "Cực kỳ quan trọng",
            important: "Quan trọng",
            helpful: "Hữu ích",
          },
          urgency: {
            immediate: "Ngay lập tức",
            high: "Cao",
            moderate: "Trung bình",
            routine: "Thông thường",
          },
          confidence: {
            high: "Độ tin cậy cao",
            moderate: "Độ tin cậy trung bình",
            low: "Độ tin cậy thấp",
          },
        },
        likelihood: {
          unknown: "Không xác định",
        },
        executiveSummary: {
          headerTitle: "Ý kiến Y tế Độc lập Thứ hai",
          labels: {
            overallConfidence: "Độ tin cậy tổng thể:",
            diagnosticCertainty: "Mức độ chắc chắn của chẩn đoán:",
          },
          sections: {
            executiveSummaryTitle: "Tóm tắt Dự án",
            keyTakeawaysTitle: "Những điểm chính",
            reportContainsTitle: "Nội dung Báo cáo này",
            diagnosticReviewTitle: "Đánh giá Chẩn đoán",
            treatmentOptionsTitle: "Lựa chọn Điều trị",
            criticalIssuesTitle: "Các Vấn đề Quan trọng",
            actionableGuidanceTitle: "Hướng dẫn Hành động",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} chẩn đoán phân biệt, {tests} xét nghiệm được khuyến nghị",
            treatmentTemplate:
              "{alternatives} phương pháp điều trị thay thế, {trials} thử nghiệm lâm sàng phù hợp",
            criticalTemplate:
              "{redFlags} dấu hiệu cảnh báo, {gaps} lỗ hổng trong chăm sóc",
            actionableTemplate:
              "{questions} câu hỏi cho bác sĩ, {actions} hành động của bệnh nhân",
          },
          disclaimer: {
            title: "📋 Đây là Ý kiến Y tế Độc lập Thứ hai",
            description:
              "Phân tích này cung cấp một góc nhìn lâm sàng mới mẻ, độc lập về trường hợp của bạn. Nó được thiết kế để giúp bạn đặt những câu hỏi tốt hơn và đưa ra quyết định sáng suốt hơn cùng với đội ngũ y bác sĩ ung bướu của mình. Luôn thảo luận nội dung báo cáo này với bác sĩ trước khi thực hiện các thay đổi trong điều trị.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "Độ chắc chắn cao",
            moderate: "Độ chắc chắn trung bình",
            needsVerification: "Cần xác minh",
            unavailable: "Không có đánh giá",
          },
          titles: {
            certaintyAssessment: "Đánh giá Mức độ chắc chắn của Chẩn đoán",
            differentialDiagnoses: "Chẩn đoán Phân biệt",
            recommendedTests: "Xét nghiệm Bổ sung được Khuyến nghị",
            summary: "Tóm tắt Đánh giá Chẩn đoán",
          },
          labels: {
            assessment: "Đánh giá:",
            confidence: "Mức độ tin cậy:",
            explanation: "Giải thích:",
            diagnosticDataQuality: "Chất lượng dữ liệu chẩn đoán:",
          },
          differentialDiagnoses: {
            calloutTitle: "Hiểu về Chẩn đoán Phân biệt:",
            calloutDescription:
              "Đây là các tình trạng bệnh lý thay thế có khả năng giải thích cho các triệu chứng hoặc phát hiện của bạn. Khả năng xảy ra cho biết xác suất của từng phương án dựa trên dữ liệu hiện có. Hãy thảo luận những điều này với bác sĩ ung bướu nếu bạn có lo ngại.",
            empty: "Không xác định được chẩn đoán thay thế nào",
            columns: {
              condition: "Tình trạng",
              clinicalReasoning: "Lý luận lâm sàng",
            },
          },
          recommendedTests: {
            calloutTitle: "Tại sao các xét nghiệm bổ sung lại quan trọng:",
            calloutDescription:
              "Các xét nghiệm này có thể cung cấp thêm độ chắc chắn cho chẩn đoán, hướng dẫn lựa chọn điều trị hoặc loại trừ các chẩn đoán thay thế. Các xét nghiệm được ưu tiên theo mức độ khẩn cấp. Hãy thảo luận với bác sĩ ung bướu xem xét nghiệm nào phù hợp với tình trạng của bạn.",
            empty: "Hiện chưa có xét nghiệm bổ sung nào được khuyến nghị",
            columns: {
              test: "Xét nghiệm",
              whyItHelps: "Lợi ích",
            },
          },
          summary: {
            goodTitle: "✓ Cơ sở Chẩn đoán Vững chắc",
            goodDescription:
              "Chẩn đoán có vẻ đã được thiết lập rõ ràng với độ chắc chắn cao dựa trên dữ liệu hiện có. Không có chẩn đoán thay thế đáng kể hoặc lỗ hổng xét nghiệm bổ sung nào được xác định.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "Đánh giá Phương pháp Điều trị Hiện tại",
            alternativeOptions: "Các Lựa chọn Điều trị Thay thế",
            clinicalTrials: "Cơ hội Thử nghiệm Lâm sàng",
            emergingTherapies: "Các Liệu pháp Mới nổi",
            summary: "Tóm tắt Đánh giá Điều trị",
          },
          labels: {
            assessment: "Đánh giá:",
            alignmentWithStandards: "Mức độ phù hợp với tiêu chuẩn:",
            evidence: "Bằng chứng:",
            rationale: "Cơ sở lý luận:",
            tradeoffs: "Sự đánh đổi (Tradeoffs):",
            relevantBiomarkers: "Dấu ấn sinh học liên quan:",
            searchKeywords: "Từ khóa tìm kiếm trên ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "Hiểu về các lựa chọn thay thế trong điều trị:",
            calloutDescription:
              "Đây là các lựa chọn điều trị dựa trên bằng chứng đáng cân nhắc dựa trên trường hợp cụ thể của bạn. Mỗi lựa chọn bao gồm mức độ bằng chứng (độ mạnh của dữ liệu hỗ trợ) và phân loại NCCN nếu có. Hãy thảo luận về những lựa chọn này với bác sĩ ung bướu để hiểu phương án nào có thể phù hợp với bạn.",
          },
          clinicalTrials: {
            calloutTitle: "Cách tìm các thử nghiệm lâm sàng phù hợp:",
            calloutBeforeLink:
              "Sử dụng các từ khóa được cung cấp để tìm kiếm trên",
            calloutAfterLink:
              "hoặc thảo luận với bác sĩ về các thử nghiệm phù hợp với hồ sơ dấu ấn sinh học của bạn. Các thử nghiệm lâm sàng có thể giúp bạn tiếp cận với các phương pháp điều trị tiên tiến chưa được phổ biến rộng rãi.",
          },
          emergingTherapies: {
            calloutTitle: "Về các liệu pháp mới nổi:",
            calloutDescription:
              "Đây là các phương pháp điều trị mới hiện đang được phát triển và cho thấy triển vọng đối với tình trạng của bạn. Mặc dù chưa phải là tiêu chuẩn chăm sóc, chúng có thể được cung cấp thông qua các thử nghiệm lâm sàng hoặc chương trình sử dụng thuốc nhân đạo. Hãy thảo luận với bác sĩ xem những liệu pháp này có liên quan đến trường hợp của bạn không.",
          },
          summary: {
            goodTitle: "✓ Phương pháp Hiện tại có vẻ Tối ưu",
            goodDescription:
              "Dựa trên các bằng chứng hiện tại và trường hợp cụ thể của bạn, không có lựa chọn điều trị thay thế đáng kể hoặc cơ hội thử nghiệm lâm sàng nào được xác định có thể cải thiện rõ rệt phương pháp hiện tại. Điều này cho thấy kế hoạch điều trị đang phù hợp tốt với các thực hành tốt nhất.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "Đã sao chép vào bộ nhớ tạm",
            questionCopiedDescription: "Đã sao chép câu hỏi",
            allCopiedDescription: "Đã sao chép tất cả câu hỏi",
          },
          clipboard: {
            headerTitle: "Câu hỏi dành cho Bác sĩ (từ Báo cáo Ý kiến Thứ hai)",
            contextLabel: "Bối cảnh:",
            priorityLabels: {
              critical: "NGUY CẤP",
              important: "QUAN TRỌNG",
              helpful: "HỮU ÍCH",
            },
          },
          questions: {
            title: "Câu hỏi dành cho Bác sĩ của bạn",
            calloutTitle: "Cách sử dụng các câu hỏi này:",
            calloutDescription:
              "Các câu hỏi này được điều chỉnh cho phù hợp với tình trạng cụ thể của bạn và được ưu tiên theo tầm quan trọng lâm sàng. Các câu hỏi nguy cấp có thể ảnh hưởng đến các quyết định điều trị ngay lập tức, trong khi các câu hỏi quan trọng giúp làm rõ chiến lược và các câu hỏi hữu ích giúp tăng cường hiểu biết. Hãy sao chép từng câu hỏi hoặc toàn bộ danh sách để mang theo trong lần khám tới.",
            copyAll: "Sao chép Tất cả Câu hỏi",
            whyThisMatters: "Tại sao điều này lại quan trọng:",
            copyQuestion: "Sao chép Câu hỏi",
          },
          patientActions: {
            title: "Hành động Khuyến nghị cho Bệnh nhân",
            calloutTitle: "Thực hiện Hành động:",
            calloutDescription:
              "Đây là các bước cụ thể bạn có thể thực hiện để tối ưu hóa việc chăm sóc của mình. Các hành động được ưu tiên theo mức độ khẩn cấp (Ngay lập tức = trong vòng vài ngày, Cao = trong vòng 1-2 tuần, Trung bình = lần khám tới, Thông thường = dài hạn). Hãy đánh dấu vào các hành động khi bạn hoàn thành chúng.",
          },
          prep: {
            title: "Chuẩn bị cho Lần khám tới",
            tipsTitle: "Mẹo để có một cuộc thảo luận hiệu quả:",
            items: {
              shareTitle: "Chia sẻ báo cáo này:",
              shareDescription:
                "Mang theo một bản sao của ý kiến thứ hai này (hoặc chia sẻ bản điện tử) cho bác sĩ ung bướu trước hoặc trong khi khám.",
              startTitle: "Bắt đầu với các câu hỏi nguy cấp:",
              startDescription:
                "Giải quyết các câu hỏi ưu tiên cao trước đề phòng trường hợp không đủ thời gian.",
              notesTitle: "Ghi chú:",
              notesDescription:
                "Ghi lại (hoặc ghi âm nếu được phép) các câu trả lời của bác sĩ để xem lại sau.",
              clarifyTitle: "Yêu cầu làm rõ:",
              clarifyDescription:
                "Nếu câu trả lời không rõ ràng, hãy yêu cầu bác sĩ giải thích bằng các thuật ngữ đơn giản hơn hoặc cung cấp thêm tài liệu.",
              timeTitle: "Yêu cầu thời gian để quyết định:",
              timeDescription:
                "Nếu có những thay đổi lớn trong điều trị được thảo luận, bạn có thể yêu cầu thêm thời gian để suy nghĩ hoặc tham khảo thêm ý kiến khác.",
            },
          },
          whyLabel: "Lý do: ",
        },
        criticalIssues: {
          noIssues: {
            title: "Đánh giá Chăm sóc",
            goodTitle: "✓ Không xác định được Vấn đề Quan trọng nào",
            goodDescription:
              "Không có dấu hiệu cảnh báo đáng kể hoặc lỗ hổng quan trọng nào được xác định trong phương pháp chăm sóc hiện tại. Điều này cho thấy việc chăm sóc đang được quản lý phù hợp dựa trên các thông tin hiện có.",
          },
          redFlags: {
            title: "Dấu hiệu Cảnh báo (Red Flags)",
            calloutTitle: "Hiểu về các Dấu hiệu Cảnh báo:",
            calloutDescription:
              "Đây là các mô hình hoặc vấn đề đáng lo ngại cần được chú ý ngay lập tức. Các dấu hiệu cảnh báo được ưu tiên theo mức độ nghiêm trọng (Nguy cấp → Cao → Trung bình). Hãy thảo luận những phát hiện này với bác sĩ ung bướu càng sớm càng tốt.",
          },
          gaps: {
            title: "Lỗ hổng trong Chăm sóc",
            calloutTitle: "Về các Lỗ hổng trong Chăm sóc:",
            calloutDescription:
              "Đây là các yếu tố chăm sóc tiêu chuẩn dường như bị thiếu hoặc không đầy đủ dựa trên thông tin hiện có. Các lỗ hổng được ưu tiên theo mức độ khẩn cấp (Ngay lập tức → Cao → Trung bình → Thông thường). Giải quyết các lỗ hổng này có thể cải thiện kết quả hoặc chất lượng chăm sóc.",
            potentialImpactLabel: "Tác động Tiềm tàng:",
          },
          guidance: {
            title: "Cách giải quyết các vấn đề này",
            recommendedNextSteps: "Các bước Tiếp theo Khuyến nghị:",
            steps: {
              reviewTitle: "Đánh giá cùng Bác sĩ của bạn:",
              reviewDescription:
                "Chia sẻ báo cáo ý kiến thứ hai này với đội ngũ chăm sóc của bạn. Yêu cầu họ giải quyết từng dấu hiệu cảnh báo và lỗ hổng đã được xác định.",
              prioritizeTitle: "Ưu tiên theo Mức độ nghiêm trọng/Khẩn cấp:",
              prioritizeDescription:
                "Tập trung trước tiên vào các vấn đề nguy cấp/tức thời, sau đó giải quyết các mục ưu tiên cao.",
              documentTitle: "Ghi chép các Câu trả lời:",
              documentDescription:
                "Ghi lại cách bác sĩ ung bướu giải quyết từng mối lo ngại. Nếu các giải thích không rõ ràng, hãy yêu cầu làm rõ.",
              considerTitle: "Cân nhắc một Ý kiến Y tế Thứ hai Trực tiếp:",
              considerDescription:
                "Nếu bạn vẫn lo lắng về cách các vấn đề đang được giải quyết, bạn có thể muốn tham khảo ý kiến trực tiếp của một bác sĩ ung bướu khác.",
            },
          },
        },
        candidAssessment: {
          title: "Đánh giá Thẳng thắn",
          calloutTitle: "Phần này Cung cấp những gì:",
          calloutDescription:
            "Đây là một đánh giá trực tiếp, trung thực về tình trạng của bạn giống như thể bạn là người thân của bác sĩ ung bướu cung cấp ý kiến thứ hai này. Nó tổng hợp tất cả các phát hiện thành những hướng dẫn thực tế, đơn giản về thế mạnh trong phương pháp hiện tại của bạn và các lĩnh vực cần lo ngại.",
          quickReference: {
            title: "Tham khảo Nhanh: Những điểm cần tập trung",
            items: {
              onlyOne: {
                title: "Nếu bạn chỉ có thời gian để xem một phần:",
                prefix: "Bắt đầu với thẻ",
                suffix:
                  "để xác định bất kỳ dấu hiệu cảnh báo hoặc lỗ hổng nào cần chú ý ngay lập tức.",
              },
              doctorVisit: {
                title: "Nếu bạn đang chuẩn bị cho một lần khám bệnh:",
                prefix: "Tập trung vào thẻ",
                suffix:
                  ", nơi chứa các câu hỏi được ưu tiên và tính năng sao chép vào bộ nhớ tạm để chuẩn bị dễ dàng.",
              },
              treatmentOptions: {
                title: "Nếu bạn muốn khám phá các lựa chọn điều trị:",
                prefix: "Xem xét thẻ",
                suffix:
                  "để biết các phương pháp thay thế dựa trên bằng chứng, thử nghiệm lâm sàng và các liệu pháp mới nổi liên quan đến trường hợp của bạn.",
              },
              diagnosisConcerns: {
                title: "Nếu bạn có lo ngại về chẩn đoán:",
                prefix: "Kiểm tra thẻ",
                suffix:
                  "để đánh giá mức độ chắc chắn của chẩn đoán, các chẩn đoán phân biệt và các xét nghiệm bổ sung được khuyến nghị.",
              },
            },
          },
          reminders: {
            title: "Nhắc nhở Quan trọng",
            disclaimerTitle:
              "Đây là ý kiến thứ hai, không thay thế cho đội ngũ chăm sóc của bạn",
            disclaimerDescription:
              "Phân tích này dựa trên các tài liệu hiện có và các hướng dẫn lâm sàng tiêu chuẩn. Bác sĩ ung bướu của bạn có thêm bối cảnh về trường hợp của bạn (trạng thái hoạt động, bệnh kèm theo, sở thích cá nhân, các yếu tố hậu cần) ảnh hưởng đến các quyết định điều trị. Hãy sử dụng báo cáo này như một công cụ để thảo luận, không phải là lời khuyên y tế dứt khoát.",
            nextSteps: "Các bước Tiếp theo:",
            items: {
              share:
                "Chia sẻ báo cáo này với bác sĩ ung bướu và đội ngũ chăm sóc của bạn",
              discuss:
                "Thảo luận về bất kỳ sự khác biệt nào giữa đánh giá này và kế hoạch hiện tại của bạn",
              ask: "Yêu cầu bác sĩ giải quyết các lo ngại hoặc lỗ hổng cụ thể đã được xác định",
              consider:
                "Nếu bạn vẫn không chắc chắn, hãy cân nhắc một ý kiến thứ hai trực tiếp với một bác sĩ ung bướu khác",
              remember:
                "Hãy nhớ rằng: Bạn có quyền hiểu về phương pháp điều trị của mình và đặt câu hỏi",
            },
          },
        },
      },
      credits: {
        reserveError:
          "Vui lòng nạp thêm tín dụng để tiếp tục. Chúng tôi không thể giữ chỗ tín dụng cho yêu cầu này.",
        creditsRequiredTitle: "Yêu cầu tín dụng",
        notEnoughCredits:
          "Không đủ tín dụng. Mỗi phân tích tốn {credits} tín dụng.",
        couldNotReserve:
          "Chúng tôi không thể giữ chỗ tín dụng cho yêu cầu này. Vui lòng nạp thêm tín dụng và thử lại.",
        availableBalance: "{balance} tín dụng khả dụng",
        freeTrialRemaining:
          "Còn lại {remaining} lần chạy miễn phí ({total} tín dụng dùng thử miễn phí)",
        purchaseButton: "Mua tín dụng",
      },
      form: {
        summaryToggleLabel: "Thêm câu hỏi riêng của bạn (tùy chọn)",
        questionLabel: "Câu hỏi cụ thể",
        counterTemplate: "{count} / 500 ký tự",
        placeholder:
          "Ví dụ: Với kết quả chụp chiếu gần đây, tôi có nên cân nhắc chuyển sang liệu pháp kết hợp không?",
        helper:
          "Câu hỏi này sẽ được trả lời bổ sung bên cạnh các nội dung mặc định.",
        refreshingHelper:
          "Đang làm mới ý kiến thứ hai của bạn—thường mất 2–5 phút.",
        submitLabel: "Gửi yêu cầu đánh giá",
        submitQueuedLabel: "Đã gửi yêu cầu",
        queuedHelper:
          "Chúng tôi sẽ thông báo ngay khi báo cáo hoàn tất (thường mất 2–5 phút).",
      },
      list: {
        noOpinionYet: "Chưa có ý kiến thứ hai nào được tạo cho phác đồ này.",
      },
      toasts: {
        queuedTitle: "Đã gửi yêu cầu thành công",
        queuedDescriptionTemplate:
          "Kết quả đánh giá cho {guideline} sẽ có trong vài phút.",
        errorTitle: "Không thể gửi yêu cầu",
        alreadyLatest: "Báo cáo mới nhất đã khớp với dữ liệu đầu vào hiện tại.",
        paymentRequired: "Vui lòng nạp thêm tín dụng để sử dụng tính năng này.",
        copied: "Đã sao chép báo cáo vào bảng tạm.",
        copyFailed: "Không thể sao chép báo cáo.",
      },
      statuses: {
        queued: "Trong hàng đợi",
        processing: "Đang xử lý",
        completed: "Hoàn tất",
        failed: "Thất bại",
        unknown: "không rõ",
      },
      errors: {
        unknownIntent: "Yêu cầu không hợp lệ.",
        missingGuideline: "Thiếu lựa chọn phác đồ.",
        serverConfiguration: "Lỗi cấu hình máy chủ. Vui lòng thử lại.",
        unexpected: "Đã xảy ra lỗi. Vui lòng thử lại.",
      },
      jobs: {
        title: "Lịch sử yêu cầu",
        description: "Trạng thái xử lý của 10 yêu cầu gần nhất",
        columns: {
          guideline: "Phác đồ",
          status: "Trạng thái",
          attempts: "Lần thử",
          queued: "Thời gian gửi",
          completed: "Hoàn tất",
          error: "Lỗi",
        },
      },
      progress: {
        title: "Đang phân tích",
        stageLabel: "Tiến độ",
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "Quá trình này thường mất 1–2 phút.",
        takingLonger:
          "Hệ thống đang xử lý kỹ hơn dự kiến. Vui lòng đợi thêm chút…",
        canLeave:
          "Bạn có thể rời trang này, chúng tôi sẽ thông báo khi hoàn tất.",
        retryAttemptTemplate: "Thử lại lần {current} / {max}",
        unknownGuideline: "Phân tích hướng dẫn",
        stages: {
          queued: {
            title: "Trong hàng đợi",
            description: "Yêu cầu của bạn sắp được xử lý…",
          },
          loadingAnalysis: {
            title: "Đang tải dữ liệu",
            description: "Đang tổng hợp thông tin phác đồ và hồ sơ bệnh án…",
          },
          generatingOpinion: {
            title: "Đang tạo đánh giá",
            description: "Đang phân tích chi tiết và xây dựng báo cáo độc lập…",
          },
          completed: {
            title: "Hoàn tất",
            description: "Báo cáo ý kiến thứ hai đã sẵn sàng.",
          },
          failed: {
            title: "Thất bại",
            description: "Không thể hoàn thành phân tích. Vui lòng thử lại.",
          },
        },
        errors: {
          generic:
            "Có lỗi xảy ra. Vui lòng thử lại hoặc liên hệ hỗ trợ nếu sự cố vẫn tiếp diễn.",
        },
        progressAriaLabel: "Tiến trình phân tích ý kiến thứ hai",
      },
      printHeader: {
        title: "Báo cáo ý kiến thứ hai Polaris",
        subtitle: "Đánh giá độc lập bằng AI về chẩn đoán và kế hoạch điều trị",
      },
    },
    marketplace: {
      breadcrumb: "Đóng góp R&D",
      pageTitle: "Đóng góp R&D",
      pageDescriptionTemplate:
        "{name}, hãy đóng góp cho R&D đã được phê duyệt theo điều kiện của bạn. Dữ liệu của bạn chỉ được dùng để hỗ trợ nghiên cứu nhằm cải thiện thuốc và liệu pháp—không dùng cho mục đích tiếp thị. Chọn chiến dịch, rút lại bất cứ lúc nào và theo dõi thù lao tại một nơi.",
      nameFallback: "Bệnh nhân",
      empty: {
        title: "Chưa có chiến dịch phù hợp",
        description:
          "Các chiến dịch nghiên cứu sẽ xuất hiện tại đây khi hệ thống tìm thấy sự tương thích với dữ liệu hồ sơ của bạn.",
        cta: "Cập nhật hồ sơ",
      },
      header: {
        matches: "{count} chiến dịch phù hợp",
      },
      safety: {
        title: "Quy trình bảo mật 3 lớp",
        bullets: {
          consent: "Bạn nắm toàn quyền kiểm soát việc chia sẻ dữ liệu.",
          payout: "Trạng thái thanh toán minh bạch, rõ ràng.",
          exports: "Lịch sử xuất dữ liệu và kiểm toán đầy đủ.",
        },
      },
      protection: {
        title: "Cách chúng tôi bảo vệ dữ liệu của bạn",
        description:
          "Mọi chiến dịch đều công khai tổ chức thực hiện, quyền lợi, loại dữ liệu cần thu thập và thời gian xử lý. Bạn có thể rút lại quyền chia sẻ bất cứ lúc nào.",
        badges: {
          consentLogged: "Ghi nhận đồng thuận",
          payoutTracked: "Theo dõi thanh toán",
          exportAudited: "Kiểm toán xuất dữ liệu",
        },
        assistant: {
          button: "Nhờ Trợ lý Polaris kiểm tra điều khoản",
          toastTitle: "Cần trợ giúp?",
          toastDescription:
            "Trợ lý có thể giúp bạn soạn câu hỏi gửi tới điều phối viên nghiên cứu.",
        },
        rules: {
          title: "Quy định chương trình",
          items: {
            rndOnly:
              "Chỉ dành cho R&D được phê duyệt — không dùng cho tiếp thị.",
            internalTraining:
              "Không huấn luyện AI bên thứ ba. Cho phép huấn luyện mô hình nội bộ Polaris.",
            compensation:
              "Thù lao được nhà tài trợ chi trả theo mỗi lần xuất, có mã tham chiếu theo dõi.",
            revocation:
              "Thu hồi bất cứ lúc nào; việc thu hồi sẽ hủy ngay các lệnh xuất đang chờ.",
          },
        },
      },
      cohortMatches: {
        title: "Cơ hội tham gia nghiên cứu",
        description:
          "Hệ thống tự động đối chiếu hồ sơ sức khỏe của bạn với tiêu chí các nhóm nghiên cứu mỗi đêm. Hãy xem xét kỹ lưỡng trước khi quyết định tham gia.",
        empty:
          "Chưa tìm thấy nhóm nghiên cứu phù hợp. Hãy quay lại sau khi cập nhật thêm hồ sơ.",
        table: {
          campaign: "Chiến dịch",
          reason: "Lý do phù hợp",
          matchedAt: "Thời điểm khớp",
        },
        unknownCampaign: "Chiến dịch không xác định",
        reasonFallback: "Đáp ứng tiêu chí nghiên cứu",
      },
      campaigns: {
        title: "Danh sách chiến dịch",
        description:
          "Duyệt qua các chương trình phù hợp và quyết định tham gia hoặc ngừng tham gia bất cứ lúc nào.",
        organizationFallback: "Nghiên cứu độc lập",
        badge: {
          consented: "Đã tham gia",
          review: "Xem xét",
        },
        rewardLabel: "Thù lao {amount}",
        descriptionFallback: "Chưa có mô tả.",
      },
      consent: {
        title: "Bảng điều khiển quyền riêng tư",
        description:
          "Cấp quyền, xem lại hoặc thu hồi quyền truy cập cho từng chiến dịch cụ thể. Thay đổi có hiệu lực ngay lập tức.",
        receipt: {
          title: "Biên nhận đồng ý",
          description:
            "Để phục vụ kiểm toán, Polaris lưu một mã băm biên nhận được mã hóa cho mỗi lần cập nhật đồng ý (lưu trữ vô thời hạn).",
          hashLabel: "Mã băm biên nhận",
          jsonTitle: "JSON của biên nhận",
          integrity: {
            verified: "Đã xác minh",
            unverified: "Chưa xác minh",
          },
          readOnlyDescriptionTemplate: "Biên nhận chỉ đọc cho {name}",
          copy: "Sao chép mã băm",
          copied: "Đã sao chép",
          copyError: "Chúng tôi không thể sao chép mã băm đó. Hãy thử lại.",
          unavailable: "Chưa khả dụng",
        },
        status: {
          pending: "Chờ xem xét",
          active: "Đang chia sẻ",
          revoked: "Đã dừng chia sẻ",
        },
        rewardLedger: {
          title: "Sổ theo dõi thù lao",
          empty:
            "Chưa có ghi nhận thanh toán nào. Các khoản thanh toán sẽ xuất hiện tại đây sau khi được xử lý.",
          table: {
            amount: "Số tiền",
            type: "Hình thức",
            status: "Trạng thái",
            notes: "Ghi chú",
          },
        },
        exports: {
          title: "Lịch sử chia sẻ dữ liệu",
          empty:
            "Chưa có dữ liệu nào được xuất. Lịch sử chia sẻ sẽ được ghi lại tại đây.",
          table: {
            exported: "Thời gian xuất",
            dataTypes: "Loại dữ liệu",
            records: "Số lượng bản ghi",
            paymentStatus: "Trạng thái thanh toán",
            reference: "Mã tham chiếu",
            download: "Tải xuống",
          },
          caption: "Lịch sử xuất dữ liệu cho chiến dịch đã chọn",
          actions: {
            generate: "Tạo bản xuất",
            generating: "Đang tạo…",
            download: "Tải xuống",
            downloadAria: "Tải xuống bản xuất {format}",
            expired: "Liên kết đã hết hạn",
            unavailable: "Chưa sẵn sàng",
            expiresLabel: "Liên kết hết hạn {date}",
          },
        },
        batches: {
          title: "Đợt thanh toán",
          empty: "Chưa có đợt thanh toán nào được ghi nhận.",
          caption: "Các đợt thanh toán gần đây đã được gửi đi xử lý.",
          table: {
            batch: "Mã đợt",
            processor: "Bên xử lý",
            items: "Số mục",
            submitted: "Ngày gửi",
            status: "Trạng thái",
          },
          description:
            "Các khoản thanh toán được xử lý qua hàng đợi thanh toán Polaris. Bạn có thể xem các đợt thanh toán gần nhất bên dưới.",
        },
        toggleLabel:
          "Cho phép Polaris chia sẻ dữ liệu đã khử danh cho chiến dịch này.",
        toggleHelper:
          "Bạn có thể thu hồi đồng ý ngay lập tức. Thu hồi sẽ dừng các lần xuất trong tương lai và hủy các lệnh xuất đang chờ.",
        emptyState:
          "Chọn một chiến dịch để quản lý đồng ý và xem lại các khoản thanh toán.",
        revocationDialog: {
          title: "Thu hồi đồng ý",
          description:
            "Cho chúng tôi biết lý do bạn thu hồi đồng ý. Chúng tôi ghi nhận thông tin này cùng với lịch sử thanh toán và xuất dữ liệu để đảm bảo tuân thủ.",
          reasonLabel: "Lý do (không bắt buộc)",
          reasonPlaceholder: "Chia sẻ lý do thu hồi đồng ý…",
          recentReferences: "Mã tham chiếu thanh toán gần đây",
          noReferences:
            "Chưa có mã tham chiếu thanh toán. Bạn vẫn có thể thu hồi ngay — thay đổi có hiệu lực ngay lập tức.",
          cancel: "Hủy",
          submit: "Thu hồi đồng ý",
          submitting: "Đang thu hồi…",
        },
        payoutReferences: {
          copiedBadge: "Đã sao chép",
          copyLabel: "Sao chép mã tham chiếu thanh toán {reference}",
          copyError: "Không thể sao chép mã tham chiếu. Vui lòng thử lại.",
          title: "Mã tham chiếu thanh toán gần đây",
          description:
            "Biên lai xuất dữ liệu kèm mã tham chiếu sẽ hiển thị tại đây sau khi các đợt thanh toán được đối soát.",
          copied: "Đã sao chép mã tham chiếu vào bộ nhớ tạm.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Đã cấp quyền chia sẻ",
          grantedDescription:
            "Polaris sẽ bao gồm dữ liệu đã ẩn danh của bạn trong lần xuất tiếp theo.",
          revokedTitle: "Đã thu hồi quyền chia sẻ",
          revokedDescription:
            "Các lần xuất trong tương lai sẽ dừng ngay lập tức.",
          updateFailedTitle: "Không thể cập nhật quyền chia sẻ",
        },
        exports: {
          queuedTitle: "Đã đưa vào hàng đợi xuất dữ liệu",
          queuedDescriptionTemplate:
            "Đã đưa {count} bản ghi vào hàng đợi để xuất dữ liệu.",
          queuedDescriptionFallback:
            "Tác vụ xuất dữ liệu đã được xếp hàng. Theo dõi bên dưới để hoàn tất.",
          failedTitle: "Xuất dữ liệu thất bại",
          queueNotConfigured: "Hàng đợi xuất dữ liệu chưa được cấu hình.",
          sectionRequired: "Chọn ít nhất một phần để xuất dữ liệu.",
          startFailed: "Không thể bắt đầu xuất dữ liệu. Vui lòng thử lại sau.",
        },
      },
      apiErrors: {
        campaignNotFound: "Không tìm thấy chiến dịch.",
        campaignNotAcceptingResponses:
          "Chiến dịch này hiện không nhận phản hồi.",
        consentChangeNotConfirmed: "Không thể xác nhận thay đổi sự đồng ý.",
      },
      tips: {
        title: "Mẹo nhỏ cho bạn",
        description: "Nắm vững quyền lợi và trách nhiệm của mình.",
        entries: {
          reviewConsent: {
            title: "Đọc kỹ điều khoản",
            description:
              "Mỗi chiến dịch đều có văn bản thỏa thuận pháp lý. Polaris lưu trữ mọi phiên bản để đảm bảo tính minh bạch.",
          },
          trackPayouts: {
            title: "Theo dõi thanh toán",
            description:
              "Các khoản thanh toán đang chờ sẽ chuyển sang trạng thái đã gửi khi hệ thống xử lý xong. Chúng tôi sẽ thông báo cho bạn trong Trang chủ Trợ lý.",
          },
          controlExports: {
            title: "Kiểm soát dữ liệu",
            description:
              "Bạn có thể tải xuống lịch sử xuất dữ liệu hoặc dừng chia sẻ bất cứ lúc nào. Polaris sẽ tự động cập nhật với các đối tác.",
          },
        },
      },
      summaryCards: {
        earnings: {
          title: "Thu nhập trọn đời",
          helper:
            "Tổng thù lao từ các khoản thanh toán đã đối soát, được tài trợ bởi đối tác trên tất cả chiến dịch.",
        },
        consents: {
          title: "Đồng ý đang hoạt động",
          valueTemplate: "{active} / {total}",
          helper:
            "Theo dõi số chiến dịch có thể nhận dữ liệu đã khử danh của bạn.",
          activeLabel: "Đang hoạt động",
        },
        privacy: {
          title: "Cam kết bảo mật",
          helper:
            "Bạn kiểm soát bằng cơ chế đồng ý theo từng chiến dịch, quyền thu hồi và lịch sử xuất. Việc phát hành bị tắt cho đến khi xác thực quyền riêng tư được phê duyệt.",
          bullets: {
            encrypt: "Dữ liệu xuất được mã hóa với liên kết tải có thời hạn.",
            audit:
              "Lịch sử đồng ý, thanh toán và xuất dữ liệu được ghi nhận theo từng chiến dịch.",
            revoke: "Thu hồi đồng ý sẽ dừng chia sẻ dữ liệu ngay lập tức.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Theo dõi chỉ số sinh học",
      breadcrumb: "Chỉ số sinh học",
      pageTitle: "Theo dõi chỉ số sinh học",
      pageDescription:
        "Theo dõi sát sao các chỉ số xét nghiệm theo thời gian, so sánh với ngưỡng an toàn và nhận cảnh báo sớm từ AI khi có dấu hiệu bất thường.",
      header: {
        showingTemplate:
          "Đang hiển thị {biomarkers} chỉ số · {readings} lần ghi · {flagged} lần bất thường",
        toggleAll: "Hiện tất cả",
        toggleFlaggedOnly: "Chỉ hiện bất thường",
      },
      empty:
        "Chưa có dữ liệu. Hãy nhập kết quả xét nghiệm đầu tiên để bắt đầu theo dõi.",
      table: {
        biomarker: "Tên chỉ số",
        trend: "Xu hướng",
        latestValue: "Giá trị mới nhất",
        referenceRange: "Ngưỡng tham chiếu",
        date: "Ngày xét nghiệm",
        status: "Đánh giá",
      },
      card: {
        readingsCount: "{count} lần đo",
        trendAria: "Biểu đồ xu hướng của {biomarker}",
        viewDescriptionAria: "Xem mô tả về {biomarker}",
        latestValue: "Kết quả mới nhất",
        referenceRange: "Ngưỡng an toàn",
        date: "Ngày đo",
        status: "Trạng thái",
      },
      dateUnknown: "Không rõ ngày",
      uploadedDateDetailTemplate: "Đã tải lên {date}",
      assistantSummary: {
        emptyNoNumeric:
          "Không có xu hướng chỉ số sinh học dạng số để hiển thị. Hãy thêm kết quả xét nghiệm có giá trị số để xem xu hướng.",
        emptyNoReadings:
          "Chưa có chỉ số sinh học nào được ghi nhận. Hãy thêm kết quả đầu tiên để trợ lý có thể theo dõi xu hướng và cảnh báo.",
        dateLabelTemplate: " vào {date}",
        flaggedOneTemplate:
          "Polaris đã đánh dấu 1 chỉ số sinh học. {biomarker} ghi nhận {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris đã đánh dấu {count} chỉ số sinh học. {biomarker} ghi nhận {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "Chỉ số này đang trong giới hạn. Mới nhất: {biomarker} {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "Tất cả {count} chỉ số sinh học dạng số đang trong giới hạn. Mới nhất: {biomarker} {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Trạng thái so sánh kết quả mới nhất với ngưỡng tham chiếu. Màu đỏ nghĩa là ngoài ngưỡng.",
      status: {
        noRange: "Chưa có ngưỡng tham chiếu",
        noRangeHelper: "Chưa thiết lập khoảng an toàn cho chỉ số này",
        above: "Cao hơn mức bình thường",
        aboveHelper: "Mức trần ≤ {max}",
        below: "Thấp hơn mức bình thường",
        belowHelper: "Mức sàn ≥ {min}",
        within: "Trong giới hạn bình thường",
        withinHelper: "Nằm trong ngưỡng an toàn",
        qualitative: "Định tính",
        qualitativeHelper: "Kết quả dạng chữ",
      },
      dialog: {
        trigger: "Thêm kết quả mới",
        title: "Ghi nhận chỉ số sinh học",
        description:
          "Cập nhật kết quả xét nghiệm mới nhất để theo dõi biến động và so sánh ngay với ngưỡng an toàn.",
        form: {
          biomarkerLabel: "Tên chỉ số",
          biomarkerPlaceholder: "Ví dụ: CA‑125, Glucose…",
          valueLabel: "Kết quả",
          unitLabel: "Đơn vị",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Ngưỡng dưới (Min)",
          refMaxLabel: "Ngưỡng trên (Max)",
          optionalPlaceholder: "Không bắt buộc",
          observedLabel: "Thời gian đo",
          saveButton: "Lưu kết quả",
          saving: "Đang lưu…",
          cancel: "Hủy bỏ",
        },
      },
      toasts: {
        saved: "Đã lưu thành công.",
        saveError: "Không thể lưu. Vui lòng thử lại.",
        invalid: "Vui lòng kiểm tra lại thông tin đã nhập.",
      },
      categories: {
        trendable: {
          title: "Dấu ấn khối u & Xét nghiệm máu",
          description:
            "Các chỉ số định lượng có thể vẽ biểu đồ theo dõi theo thời gian.",
        },
        molecular: {
          title: "Sinh học phân tử & Di truyền",
          description:
            "Các kết quả đột biến gen, tái sắp xếp hoặc nhuộm hóa mô miễn dịch (IHC).",
        },
        other: {
          title: "Các chỉ số khác",
          description: "Những kết quả xét nghiệm không thuộc hai nhóm trên.",
        },
      },
      historyDialog: {
        titleTemplate: "Lịch sử biến động {biomarker}",
        descriptionTemplate: "Chi tiết {count} lần đo gần nhất",
        empty: "Chưa có dữ liệu lịch sử",
        close: "Đóng lại",
      },
      mobileSummary: {
        text: "Theo dõi kết quả xét nghiệm theo thời gian với phân tích xu hướng và so sánh khoảng tham chiếu.",
        nextStep: "Thêm kết quả mới",
      },
    },
    deepSearch: {
      breadcrumb: "Tìm kiếm chuyên sâu",
      pageTitle: "Tìm kiếm chuyên sâu",
      pageDescription:
        "Chạy quy trình làm việc lặp lại AI + Google Search để tìm ra các lựa chọn điều trị mới, bằng chứng lâm sàng và trích dẫn phù hợp với hồ sơ của bạn.",
      reportModal: {
        userQuestionLabel: "Câu hỏi của người dùng",
        reportTitle: "Báo cáo tìm kiếm chuyên sâu Polaris",
        reportSubtitle: "Tìm kiếm tài liệu chuyên sâu có trích dẫn",
        clinicalQuestionTitle: "Câu hỏi lâm sàng",
      },
      newSearch: {
        label: "Chúng ta nên nghiên cứu gì?",
        title: "Bắt đầu tìm kiếm mới",
        description:
          "Mô tả câu hỏi lâm sàng hoặc quyết định điều trị mà bạn đang khám phá.",
        placeholder:
          "Ví dụ: Điều tra các liệu pháp nhắm mục tiêu và chiến lược kết hợp cho ung thư vú di căn ER+/HER2- sau khi tiến triển với CDK4/6.",
        button: "Bắt đầu Tìm kiếm chuyên sâu",
        buttonLoading: "Đang bắt đầu…",
        helper:
          "Chúng tôi sẽ chạy quy trình AI + Google Search trong 3 vòng: bắt đầu rộng, đi sâu vào các manh mối hứa hẹn, sau đó xác thực bằng các nghiên cứu điển hình và thử nghiệm.",
        suggestionsLabel: "Cần cảm hứng?",
        suggestions: [
          "Các lựa chọn điều trị mới nhất cho loại ung thư và giai đoạn của tôi là gì?",
          "So sánh tác dụng phụ và hiệu quả của các lựa chọn điều trị hiện tại của tôi.",
          "Kết quả dấu ấn sinh học của tôi có ý nghĩa gì đối với các lựa chọn điều trị?",
          "Khám phá các lựa chọn liệu pháp miễn dịch có sẵn cho tình trạng của tôi.",
        ],
        placeholderTitle: "Bắt đầu Tìm kiếm chuyên sâu đầu tiên của bạn",
        placeholderDescription:
          "Hãy cho chúng tôi biết bạn muốn nghiên cứu gì và chúng tôi sẽ chạy quy trình làm việc 3 vòng AI + Google Search cho bạn.",
        badges: {
          geminiWithSearch: "AI + Google Search",
          rounds: "Vòng: 3",
          references: "Tham khảo: trích dẫn nội tuyến + nguồn được chọn lọc",
        },
        toastSuccess:
          "Tìm kiếm chuyên sâu đã được xếp hàng. Chúng tôi sẽ thông báo khi hoàn tất.",
        toastError: "Không thể bắt đầu tìm kiếm. Vui lòng thử lại.",
        paymentRequiredToast: "Thêm tín dụng để bắt đầu tìm kiếm chuyên sâu.",
      },
      previousSearches: {
        title: "Tìm kiếm trước đây",
        description:
          "Chọn một báo cáo để xem kết quả đầy đủ, phân tích từng vòng và tài liệu tham khảo.",
        empty:
          "Chưa có tìm kiếm nào. Bắt đầu Tìm kiếm chuyên sâu đầu tiên của bạn ở trên.",
        filterPlaceholder: "Lọc theo chẩn đoán, dấu ấn sinh học hoặc điều trị",
        clearFilter: "Xóa",
        noMatches: "Không có tìm kiếm nào khớp với bộ lọc của bạn.",
        placeholderTitle: "Chọn một báo cáo để xem kết quả",
        placeholderDescription:
          "Sử dụng bảng điều khiển bên trái để mở lại báo cáo hoặc tạo truy vấn mới.",
        viewLatest: "Xem báo cáo mới nhất",
      },
      errors: {
        queryTooShort:
          "Hãy cho chúng tôi biết bạn muốn nghiên cứu gì (ít nhất 8 ký tự).",
        insufficientData:
          "Cần ít nhất một tài liệu hoặc tự báo cáo để chạy Tìm kiếm chuyên sâu.",
        unknownAction: "Hành động không xác định",
        roundSummaryFallback: "Không thể tạo tóm tắt cho vòng này.",
      },
      apiErrors: {
        reportIdRequired: "Yêu cầu ID báo cáo",
        patientIdRequired: "Yêu cầu ID bệnh nhân",
        reportNotFound: "Không tìm thấy báo cáo",
      },
      credits: {
        title: "Yêu cầu tín dụng",
        description:
          "Bạn không có đủ tín dụng để chạy tìm kiếm sâu. Mỗi phân tích tốn {credits} tín dụng.",
        available: "{count} tín dụng khả dụng",
        freeTrial:
          "Còn lại {runs} lần chạy miễn phí ({credits} tín dụng dùng thử miễn phí)",
        purchase: "Mua tín dụng",
      },
      reportViewer: {
        disclaimer:
          "Tìm kiếm chuyên sâu hiện chạy ba vòng nghiên cứu tự động. Kết quả không thay thế cho lời khuyên y tế.",
        tabs: {
          answer: "Trả lời",
          sources: "Nguồn",
          details: "Chi tiết",
        },
        actions: {
          copy: "Sao chép",
          print: "In",
        },
        toasts: {
          copied: "Đã sao chép báo cáo vào bảng tạm.",
          copyFailed: "Không thể sao chép báo cáo.",
        },
        helpers: {
          queued: "Tìm kiếm chuyên sâu của bạn đang chờ và sẽ bắt đầu ngay…",
          processing:
            "Đang nghiên cứu và phân tích nguồn. Quá trình này có thể mất vài phút…",
          failed: "Đã xảy ra lỗi trong quá trình tìm kiếm. Vui lòng thử lại.",
          groundingUnavailable:
            "Không thể xác minh các nguồn nghiên cứu sau nhiều lần thử. Không có tín dụng nào được sử dụng. Hãy bắt đầu tìm kiếm mới để thử lại.",
          evidenceValidationFailed:
            "Không thể xác thực an toàn bằng chứng nghiên cứu sau nhiều lần thử. Không có tín dụng nào được sử dụng. Hãy bắt đầu tìm kiếm mới để thử lại.",
        },
        emptyTitle: "Báo cáo Tìm kiếm chuyên sâu",
        emptyDescription: "Chọn một tìm kiếm trước đó để xem kết quả.",
        emptyHelper:
          "Bắt đầu một tìm kiếm chuyên sâu mới để tạo báo cáo nghiên cứu tùy chỉnh với các trích dẫn nội tuyến.",
        headerTitle: "Tìm kiếm chuyên sâu bằng AI",
        answer: {
          keySourcesTitle: "Nguồn chính",
          keySourcesDescription: "Một vài nguồn hỗ trợ cho bản tóm tắt này.",
          viewAllSources: "Xem tất cả nguồn",
        },
        status: {
          completed: "Hoàn tất",
          failed: "Thất bại",
          researching: "Đang nghiên cứu",
          queued: "Đang chờ",
          round1: "Vòng 1: Quét toàn cảnh (Rộng)",
          round2: "Vòng 2: Đi sâu",
          round3: "Vòng 3: Xác thực",
          generating: "Đang tạo báo cáo cuối cùng…",
        },
        progressLabel: "Tiến độ vòng",
        patientContext: {
          title: "Bối cảnh bệnh nhân",
          description:
            "Ảnh chụp nhanh + dấu ấn sinh học được chia sẻ với trình nghiên cứu.",
          contextTitle: "Ảnh chụp bối cảnh",
          contextEmpty: "Không có ảnh chụp bối cảnh.",
          biomarkerTitle: "Tóm tắt dấu ấn sinh học",
          biomarkerEmpty: "Không có dữ liệu dấu ấn sinh học.",
        },
        rounds: {
          title: "Các vòng nghiên cứu",
          description:
            "Mỗi vòng xây dựng dựa trên vòng trước để đưa ra bằng chứng chất lượng cao hơn.",
          awaitingFirst: "Đang chờ kết quả vòng đầu tiên…",
          queuedTemplate: "{count} vòng vẫn đang chờ.",
          badgeTemplate: "Vòng {n}",
          inProgress: "Đang tiến hành",
          toggleDetails: "Chuyển đổi chi tiết vòng",
          queryPrefix: "Truy vấn:",
          keyFindings: "Phát hiện chính",
          recommendationsTitle: "Các bước tiếp theo được đề xuất",
        },
        details: {
          technicalTitle: "Chi tiết kỹ thuật",
          technicalDescription:
            "Đầu ra thô từ mỗi vòng nghiên cứu (có thể dài).",
          showTechnicalDetails: "Hiện chi tiết kỹ thuật",
          hideTechnicalDetails: "Ẩn chi tiết kỹ thuật",
        },
        mainReport: {
          title: "Báo cáo chính",
          description: "",
          pending:
            "Báo cáo cuối cùng sẽ xuất hiện sau khi tất cả các vòng hoàn tất.",
        },
        references: {
          title: "Tài liệu tham khảo",
          description:
            "Các trích dẫn nội tuyến ánh xạ đến danh sách nguồn bên dưới.",
        },
      },
      reportCard: {
        status: {
          queued: "Đang chờ",
          processing: "Đang xử lý",
          completed: "Hoàn tất",
          failed: "Thất bại",
        },
        inProgress: "Đang tiến hành",
        citationsLabel: "trích dẫn",
        readyLabel: "Báo cáo sẵn sàng",
        roundProgressTemplate: "Tiến độ vòng {done} / {total}",
      },
      citations: {
        empty:
          "Trích dẫn sẽ xuất hiện ở đây sau khi ít nhất một vòng hoàn tất.",
        viewSource: "Xem nguồn",
        publishedPrefix: "Đã xuất bản ",
        accessedPrefix: "Đã truy cập ",
      },
      mobileSummary: {
        text: "Tìm kiếm nghiên cứu y khoa và nhận tóm tắt có trích dẫn nguồn dựa trên hồ sơ sức khỏe của bạn.",
        nextStep: "Bắt đầu nghiên cứu mới",
      },
    },
    settings: {
      menu: {
        title: "Cài đặt",
        account: "Tài khoản",
        credits: "Tín dụng",
        appearance: "Giao diện",
        language: "Ngôn ngữ",
        connections: "Kết nối",
        notifications: "Thông báo",
        sessions: "Phiên đăng nhập",
        password: "Mật khẩu",
        email: "Email",
      },
      pages: {
        account: {
          title: "Tài khoản",
          avatar: "Ảnh đại diện",
          clickToChange: "Nhấn vào ảnh đại diện để thay đổi.",
          nameEmail: "Họ tên & Email",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "Đăng nhập hiện tại",
          signedInAs: "Bạn đang đăng nhập với email {email}",
          deleteAccount: "Xóa tài khoản",
          deleteDescription:
            "Tài khoản của bạn sẽ bị xóa vĩnh viễn và không thể khôi phục. Hãy cân nhắc kỹ trước khi thực hiện.",
          deleteDialog: {
            title: "Xác nhận cuối cùng",
            descriptionTemplate:
              "Hành động này không thể hoàn tác. Để xác nhận, vui lòng nhập địa chỉ email {email}.",
            placeholderTemplate: "Nhập {email} để xác nhận",
          },
          errors: {
            invalidFormData: "Dữ liệu biểu mẫu không hợp lệ.",
            adminAccountCannotDelete: "Không thể xóa tài khoản quản trị viên.",
            accountDeleted: "Đã xóa tài khoản.",
            noAvatarToDelete: "Không có ảnh đại diện để xóa.",
            avatarDeleted: "Đã xóa ảnh đại diện.",
            avatarUpdated: "Đã cập nhật ảnh đại diện.",
            invalidIntent: "Yêu cầu không hợp lệ.",
            unexpectedError: "Đã xảy ra lỗi không mong muốn.",
          },
        },
        credits: {
          title: "Tín dụng",
          description:
            "Xem số dư, nạp thêm tín dụng và theo dõi lịch sử sử dụng gần đây.",
          addCredits: {
            title: "Nạp tín dụng",
            description: "Thanh toán an toàn qua {provider}.",
            helper:
              "Tín dụng không hết hạn và dùng cho các phân tích hỗ trợ AI.",
            cta: "Nạp tín dụng với Stripe",
          },
          history: {
            title: "Giao dịch gần đây",
            description: "10 lần cập nhật tín dụng gần nhất của bạn.",
            empty: "Chưa có giao dịch nào.",
            headers: {
              date: "Ngày",
              type: "Loại",
              description: "Mô tả",
              amount: "Số lượng",
            },
          },
        },
        appearance: {
          title: "Giao diện",
          description:
            "Tùy chỉnh giao diện ứng dụng theo sở thích của bạn (Sáng/Tối/Hệ thống).",
          largeText: {
            title: "Chữ lớn",
            description:
              "Tăng kích thước chữ và khoảng cách trong toàn bộ ứng dụng.",
          },
        },
        language: {
          title: "Ngôn ngữ",
          description:
            "Lựa chọn ngôn ngữ bạn muốn sử dụng cho giao diện và các nội dung do AI tạo ra.",
          hint: "Cài đặt này sẽ áp dụng cho cả giao diện người dùng và nội dung tóm tắt từ AI.",
          save: "Lưu tùy chọn",
          saving: "Đang lưu…",
          toasts: {
            invalidSelection: "Lựa chọn ngôn ngữ không hợp lệ.",
            updated: "Đã cập nhật tùy chọn ngôn ngữ.",
          },
        },
        connections: {
          title: "Kết nối",
          description:
            "Liên kết tài khoản của bạn với các dịch vụ bên thứ ba để đăng nhập nhanh chóng.",
          status: {
            connectedOnTemplate: "Đã kết nối vào {date}",
            notConnected: "Chưa kết nối",
          },
          actions: {
            connect: "Kết nối",
            disconnect: "Ngắt kết nối",
            connecting: "Đang kết nối…",
            disconnecting: "Đang ngắt kết nối…",
          },
          toasts: {
            connectFailed: "Không thể kết nối.",
            disconnectFailed: "Không thể ngắt kết nối.",
          },
        },
        notifications: {
          title: "Thông báo",
          description:
            "Cài đặt cách Polaris nhắc nhở bạn về các lịch hẹn, thuốc uống và cập nhật quan trọng khác.",
          toasts: {
            unsupportedAction: "Hành động không được hỗ trợ",
            channelsRequired: "Hãy chọn ít nhất một kênh gửi.",
            updateFailed: "Không thể cập nhật tùy chọn nhắc nhở.",
            updated: "Đã cập nhật tùy chọn nhắc nhở.",
          },
          form: {
            cardTitle: "Tùy chọn nhắc nhở",
            cardDescription:
              "Thiết lập tần suất, kênh gửi và thời gian gửi nhắc nhở.",
            enableLabel: "Bật nhắc nhở",
            enableDescription:
              "Nhận thông báo nhắc nhở hàng ngày, tóm tắt tài liệu và các cơ hội thử nghiệm lâm sàng mới.",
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
            channelNames: {
              email: "Email",
              sms: "SMS",
              push: "Thông báo đẩy",
            },
            save: "Lưu tùy chọn",
            saving: "Đang lưu…",
          },
          upcoming: {
            title: "Lịch gửi sắp tới",
            description:
              "Theo dõi lần gửi tiếp theo và các nhắc nhở đã gửi gần đây.",
            nextReminder: "Lần nhắc tiếp theo",
            disabled: "Hiện đang tắt nhắc nhở.",
            recentTitle: "Nhắc nhở gần đây",
            recentEmpty: "Chưa có nhắc nhở nào được gửi.",
            table: {
              headers: {
                scheduled: "Lịch gửi",
                channel: "Kênh",
                status: "Trạng thái",
                sent: "Đã gửi",
              },
              statuses: {
                sent: "Đã gửi",
                failed: "Thất bại",
                pending: "Đang chờ",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "Lỗi",
              errorDescription: "Không thể tải thống kê thông báo.",
              cards: {
                totalTitle: "Tổng đã gửi",
                totalSubtitle: "Tổng thông báo email từ trước đến nay",
                deliveredTitle: "Đã gửi thành công",
                deliveredSubtitle: "Tỷ lệ thành công {rate}%",
                failedTitle: "Thất bại",
                failedSubtitle: "Tỷ lệ thất bại {rate}%",
                pendingTitle: "Đang chờ",
                pendingSubtitle: "Đang chờ gửi",
              },
              activity: {
                title: "Hoạt động gần đây",
                description: "Hoạt động thông báo email trong 7 ngày qua",
                legendDaily: "Hoạt động hàng ngày",
                legendSent: "Đã gửi",
                legendFailed: "Thất bại",
                emptyTitle: "Không có hoạt động gần đây",
                emptySubtitle:
                  "Hoạt động thông báo của bạn sẽ hiển thị tại đây",
              },
              quick: {
                title: "Chỉ số hiệu suất",
                description: "Các chỉ số hiệu suất gửi email",
                successRate: "Tỷ lệ gửi thành công",
                avgDaily: "Số email trung bình mỗi ngày",
                perDaySuffix: "/ngày",
                systemHealth: "Tình trạng hệ thống",
                healthGood: "Tốt",
                healthNeedsAttention: "Cần chú ý",
              },
            },
            history: {
              errorTitle: "Lỗi",
              errorDescription: "Không thể tải lịch sử thông báo.",
              headerTitle: "Lịch sử email",
              headerDescription:
                "Xem lịch sử thông báo email và trạng thái gửi",
              totalTemplate: "{count} thông báo",
              searchPlaceholder: "Tìm kiếm thông báo…",
              statusPlaceholder: "Lọc theo trạng thái",
              filterAll: "Tất cả trạng thái",
              filterSent: "Đã gửi",
              filterFailed: "Thất bại",
              filterPending: "Đang chờ",
              filterCancelled: "Đã hủy",
              emptyTitle: "Không tìm thấy thông báo",
              emptyAdjustFilters: "Thử điều chỉnh bộ lọc của bạn",
              emptyWillAppear:
                "Thông báo email của bạn sẽ hiển thị tại đây sau khi được gửi",
              loadMore: "Tải thêm (Sắp ra mắt)",
              item: {
                toPrefix: "Đến: ",
                sentTemplate: "Đã gửi {date}",
                createdTemplate: "Tạo lúc {date}",
                showMore: "Xem thêm",
                showLess: "Thu gọn",
                idLabel: "Mã thông báo:",
                errorLabel: "Lỗi:",
                templateLabel: "Mẫu:",
              },
            },
          },
        },
        email: {
          title: "Thông báo qua email",
          description:
            "Quản lý tùy chọn nhận email thông báo và bản tin từ chúng tôi.",
          cardTitle: "Cài đặt email",
          cardDescription: "Thiết lập loại email và tần suất bạn muốn nhận.",
          save: "Lưu cài đặt",
          saving: "Đang lưu…",
          unsavedChanges: "Bạn có thay đổi chưa được lưu",
          toasts: {
            saveSuccess: "Đã cập nhật tùy chọn thông báo.",
            saveError: "Không thể cập nhật tùy chọn.",
          },
          enableLabel: "Bật thông báo qua email",
          enableDescription:
            "Cho phép Polaris gửi thông báo quan trọng qua email.",
          enableDescriptionTemplate: "Nhận thông báo email tại {email}",
          frequencyLabel: "Tần suất thông báo",
          frequencyHelp: "Bạn muốn nhận thông báo thường xuyên như thế nào?",
          digestTimeLabel: "Thời gian gửi bản tóm tắt",
          digestTimeHelp:
            "Chọn thời điểm thuận tiện nhất để nhận bản tóm tắt trong ngày.",
          categoriesLabel: "Loại thông báo",
          categoriesDescription: "Chọn những nội dung bạn quan tâm.",
          testEmail: {
            button: "Email thử",
            sendingLabel: "Đang gửi…",
            firstNameFallback: "Người dùng thử",
            successToast: "Đã gửi email thử thành công.",
            errorToast: "Gửi email thử thất bại.",
          },
          frequencyOptions: {
            instant: "Ngay lập tức",
            daily: "Hằng ngày",
            weekly: "Hằng tuần",
            never: "Tắt thông báo",
          },
          categories: {
            appointments: {
              name: "Lịch hẹn",
              description: "Nhắc nhở về các cuộc hẹn khám và điều trị sắp tới.",
            },
            documents: {
              name: "Tài liệu",
              description:
                "Thông báo khi có tài liệu y khoa mới được tải lên và xử lý xong.",
            },
            messages: {
              name: "Tin nhắn",
              description:
                "Cảnh báo khi có tin nhắn mới từ bác sĩ hoặc người thân.",
            },
            biomarkers: {
              name: "Chỉ số sức khỏe",
              description:
                "Cảnh báo khi có kết quả xét nghiệm mới hoặc chỉ số vượt ngưỡng an toàn.",
            },
            tasks: {
              name: "Công việc",
              description: "Nhắc nhở các việc cần làm và hạn chót quan trọng.",
            },
            system: {
              name: "Hệ thống",
              description: "Các cập nhật quan trọng về tài khoản và bảo mật.",
            },
            marketing: {
              name: "Tin tức",
              description:
                "Cập nhật tính năng mới, mẹo sử dụng và tin tức y học.",
            },
          },
        },
        password: {
          title: "Mật khẩu",
          changeTitle: "Đổi mật khẩu",
          changeDescription:
            "Cập nhật mật khẩu mới để bảo vệ tài khoản của bạn.",
          resetTitle: "Đặt lại mật khẩu",
          resetDescription:
            "Nếu bạn quên mật khẩu hoặc muốn thiết lập mật khẩu cho tài khoản đăng nhập bằng Google/Github, hãy sử dụng tính năng này.",
          resetCta: "Gửi yêu cầu đặt lại mật khẩu ↗",
          dialog: {
            trigger: "Đổi mật khẩu",
            title: "Đổi mật khẩu",
            description:
              "Thay đổi mật khẩu tại đây. Bạn có thể đổi mật khẩu và đặt mật khẩu mới.",
            fields: {
              currentPassword: "Mật khẩu hiện tại",
              newPassword: "Mật khẩu mới",
              confirmNewPassword: "Xác nhận mật khẩu mới",
            },
            actions: {
              save: "Lưu thay đổi",
              saving: "Đang lưu…",
            },
            toasts: {
              success:
                "Đã đổi mật khẩu thành công! Các phiên đăng nhập khác đã bị thu hồi.",
              error: "Đã xảy ra lỗi không mong muốn.",
            },
          },
        },
        sessions: {
          title: "Phiên đăng nhập",
          description:
            "Quản lý các thiết bị đang đăng nhập vào tài khoản của bạn. Nếu thấy thiết bị lạ, hãy đăng xuất ngay và đổi mật khẩu.",
          errorLoading: "Lỗi khi tải danh sách phiên.",
          refresh: "Làm mới",
          empty: "Không có phiên nào.",
          toastSuccess: "Đã đăng xuất các phiên khác thành công.",
          toastError: "Đã xảy ra lỗi không mong muốn.",
          revoke: {
            trigger: "Đăng xuất các phiên khác",
            title: "Bạn có chắc không?",
            description:
              "Bạn có chắc muốn đăng xuất các phiên khác không? Thao tác này sẽ đăng xuất khỏi tất cả phiên trừ phiên hiện tại.",
            cancel: "Hủy",
            confirm: "Đăng xuất",
            confirming: "Đang đăng xuất…",
          },
          labels: {
            currentDevice: "Thiết bị hiện tại",
            ipAddress: "Địa chỉ IP: {address}",
            unknownIp: "IP không xác định",
            unknownSystem: "Hệ thống không xác định",
            unknownBrowser: "Trình duyệt không xác định",
            lastActive: "Hoạt động lần cuối: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Thêm công việc",
        addTaskDisabled: "Chỉ quản lý mới có thể thêm công việc mới.",
        adding: "Đang thêm…",
        add: "Thêm",
        addPlaceholder: "Thêm vào {column}",
        viewDetails: "Xem chi tiết",
        moveUp: "Di chuyển lên",
        moveDown: "Di chuyển xuống",
        toPreviousColumn: "Sang cột trước",
        toNextColumn: "Sang cột sau",
        dragHandleDescription: "Tay cầm kéo",
        caregiver: "Thành viên Nhóm người chăm sóc",
        unassigned: "Chưa phân công",
        noDueDate: "Không có hạn",
        due: "Hạn {date}",
        empty: {
          manage: "Chưa có công việc nào. Hãy thêm để dễ theo dõi.",
          view: "Không có công việc trong làn này.",
        },
        reorderAriaLabel: "Sắp xếp lại công việc {title}",
        normal: "Bình thường",
        priority: {
          low: "Thấp",
          normal: "Bình thường",
          high: "Cao",
          urgent: "Khẩn cấp",
        },
        keyboardInstructions: {
          grab: "Đưa focus vào tay cầm kéo và nhấn Enter hoặc Space để giữ công việc, sau đó dùng phím mũi tên để di chuyển. Nhấn Escape để hủy.",
          grabbed:
            "Đã giữ công việc. Dùng phím mũi tên để di chuyển trong/giữa các cột. Nhấn Enter để thả hoặc Escape để hủy.",
        },
        form: {
          title: "Chi tiết công việc",
          currentlyIn: "Hiện ở {column}",
          titleLabel: "Tiêu đề",
          priorityLabel: "Ưu tiên",
          dueDateLabel: "Hạn",
          descriptionLabel: "Mô tả",
          selectPriorityPlaceholder: "Chọn mức ưu tiên",
          saveChanges: "Lưu thay đổi",
          saving: "Đang lưu…",
          saveDueDate: "Lưu hạn",
          savingDueDate: "Đang lưu…",
          clearDueDate: "Xóa hạn",
          descriptionPlaceholder:
            "Thêm bối cảnh hoặc bước tiếp theo cho công việc này.",
        },
        lanes: {
          tasks: "Công việc",
          todo: "Cần làm",
          inProgress: "Đang làm",
          review: "Xem lại",
          done: "Hoàn tất",
          notSet: "Chưa đặt",
        },
        laneDescriptions: {
          todo: "Công việc hỗ trợ mới hoặc chưa được phân công.",
          inProgress:
            "Các thành viên đội chăm sóc đang tích cực xử lý các công việc này.",
          done: "Các công việc và theo dõi vừa được hoàn thành.",
        },
        summary: {
          lane: "Làn",
          assignee: "Người phụ trách",
          dueDate: "Hạn",
          priority: "Ưu tiên",
          notSet: "Chưa đặt",
        },
        activity: {
          title: "Lịch sử hoạt động",
          loading: "Đang tải hoạt động…",
          empty: "Chưa có hoạt động nào được ghi lại.",
        },
        assignSelf: "Gán cho tôi",
        clearAssignee: "Bỏ gán",
        readOnly: {
          titleLabel: "Tiêu đề",
          descriptionLabel: "Mô tả",
          noDetails: "Chưa có thêm chi tiết.",
          notice:
            "Bạn có thể xem công việc này nhưng chỉ thành viên nhóm người chăm sóc có quyền quản lý mới có thể chỉnh sửa nó.",
        },
        errors: {
          "patient-id-required": "Cần có ID bệnh nhân.",
          "permission-denied": "Bạn không có quyền quản lý công việc.",
          "title-required": "Cần có tiêu đề công việc.",
          "invalid-column": "Cột không hợp lệ.",
          "invalid-due-date": "Hạn không hợp lệ.",
          "invalid-assignment": "Thay đổi phân công không hợp lệ.",
          "task-id-required": "Cần có ID công việc.",
          "invalid-description": "Mô tả không hợp lệ.",
          "invalid-priority": "Mức ưu tiên không hợp lệ.",
          "no-changes": "Không có thay đổi nào được gửi.",
          "unsupported-action": "Hành động không được hỗ trợ.",
        },
        relativeFallback: "sắp tới",
      },
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "Giới thiệu | {app}",
        description:
          "Tìm hiểu về Polaris và sứ mệnh hỗ trợ bệnh nhân cùng người chăm sóc bằng các công cụ quản lý sức khỏe ứng dụng AI.",
      },
      hero: {
        title: "Giới thiệu Polaris",
        description:
          "Hỗ trợ bệnh nhân và người chăm sóc tự tin trong hành trình chăm sóc sức khỏe.",
      },
      mission: {
        title: "Sứ mệnh của chúng tôi",
        content:
          "Polaris được thành lập với một sứ mệnh đơn giản nhưng mạnh mẽ: giúp bệnh nhân và người thân chủ động trong hành trình chăm sóc sức khỏe. Chúng tôi tin rằng mọi người đều xứng đáng được tiếp cận các công cụ giúp việc quản lý thông tin sức khỏe trở nên dễ dàng, có tổ chức và bớt áp lực hơn.",
      },
      story: {
        title: "Câu chuyện của chúng tôi",
        content:
          "Xuất phát từ những trải nghiệm thực tế khi phải đối mặt với hệ thống y tế phức tạp, Polaris được tạo ra để thu hẹp khoảng cách giữa bệnh nhân, người chăm sóc và các chuyên gia y tế. Chúng tôi hiểu những thách thức trong việc quản lý hồ sơ bệnh án, phối hợp chăm sóc và đưa ra quyết định đúng đắn trong những thời điểm khó khăn.",
      },
      values: {
        title: "Giá trị cốt lõi",
        items: [
          {
            title: "Lấy bệnh nhân làm trung tâm",
            description:
              "Mọi thứ chúng tôi xây dựng đều bắt đầu từ bệnh nhân. Nhu cầu, quyền riêng tư và hạnh phúc của bạn là trọng tâm của mọi quyết định chúng tôi đưa ra.",
          },
          {
            title: "Quyền riêng tư là trên hết",
            description:
              "Dữ liệu sức khỏe của bạn là thiêng liêng. Chúng tôi áp dụng các biện pháp bảo mật hàng đầu trong ngành và không bao giờ bán hoặc chia sẻ thông tin cá nhân của bạn.",
          },
          {
            title: "Đổi mới dễ tiếp cận",
            description:
              "Chúng tôi tận dụng công nghệ AI tiên tiến để làm cho thông tin sức khỏe phức tạp trở nên dễ hiểu và có thể thực hiện được cho tất cả mọi người.",
          },
          {
            title: "Hỗ trợ tận tâm",
            description:
              "Chúng tôi biết chăm sóc sức khỏe có thể gây choáng ngợp. Nền tảng của chúng tôi được thiết kế để giảm căng thẳng và mang lại sự rõ ràng khi bạn cần nhất.",
          },
        ],
      },
      team: {
        title: "Đội ngũ của chúng tôi",
        content:
          "Polaris được xây dựng bởi đội ngũ tận tâm gồm các chuyên gia y tế, kỹ sư và nhà thiết kế cùng chung niềm đam mê cải thiện kết quả điều trị cho bệnh nhân thông qua công nghệ.",
      },
      cta: {
        title: "Hãy đồng hành cùng chúng tôi",
        description:
          "Bắt đầu quản lý thông tin sức khỏe của bạn một cách tự tin ngay hôm nay.",
        button: "Bắt đầu miễn phí",
      },
    },
    contact: {
      meta: {
        title: "Liên hệ | {app}",
        description:
          "Liên hệ với đội ngũ Polaris. Chúng tôi sẵn sàng hỗ trợ mọi câu hỏi, phản hồi và yêu cầu hỗ trợ.",
      },
      hero: {
        title: "Liên hệ",
        description:
          "Bạn có câu hỏi hoặc phản hồi? Chúng tôi rất mong được lắng nghe từ bạn.",
      },
      email: {
        title: "Hỗ trợ qua email",
        description: "Dành cho các yêu cầu chung và hỗ trợ",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "Vấn đề bảo mật",
        description: "Báo cáo lỗ hổng bảo mật",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "Thời gian phản hồi",
        description:
          "Chúng tôi thường phản hồi các yêu cầu trong vòng 24-48 giờ làm việc. Đối với các vấn đề khẩn cấp, vui lòng ghi rõ trong tiêu đề email.",
      },
      company: {
        title: "Thông tin công ty",
        name: "DPATH PTE. LTD.",
        location: "Singapore",
      },
    },
    help: {
      meta: {
        title: "Trung tâm trợ giúp | {app}",
        description:
          "Tìm câu trả lời cho các câu hỏi thường gặp về việc sử dụng Polaris để quản lý hồ sơ sức khỏe và phối hợp chăm sóc.",
      },
      hero: {
        title: "Trung tâm trợ giúp",
        description:
          "Tìm câu trả lời cho các câu hỏi thường gặp và tìm hiểu cách tận dụng tối đa Polaris.",
      },
      categories: {
        all: "Tất cả",
        gettingStarted: "Bắt đầu",
        documents: "Tài liệu & Hồ sơ",
        caregivers: "Người chăm sóc",
        aiFeatures: "Tính năng AI",
        privacy: "Quyền riêng tư & Bảo mật",
        account: "Quản lý tài khoản",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Polaris là gì?",
          answer:
            "Polaris là một nền tảng quản lý chăm sóc sức khỏe giúp bệnh nhân và người chăm sóc sắp xếp hồ sơ y tế, phối hợp chăm sóc và thu thập thông tin từ các tài liệu sức khỏe bằng công nghệ AI.",
        },
        {
          category: "gettingStarted",
          question: "Làm cách nào để tạo tài khoản?",
          answer:
            "Nhấp vào 'Bắt đầu miễn phí' trên trang chủ của chúng tôi, sau đó đăng ký bằng địa chỉ email hoặc tài khoản Google của bạn. Bạn sẽ cần xác minh email và hoàn thiện hồ sơ để bắt đầu.",
        },
        {
          category: "gettingStarted",
          question: "Sử dụng Polaris có miễn phí không?",
          answer:
            "Polaris cung cấp một gói miễn phí với các tính năng thiết yếu. Các tính năng cao cấp và tín dụng phân tích AI bổ sung có sẵn thông qua các gói trả phí của chúng tôi.",
        },
        {
          category: "documents",
          question: "Tôi có thể tải lên những loại tài liệu nào?",
          answer:
            "Bạn có thể tải lên nhiều loại tài liệu y tế khác nhau bao gồm kết quả xét nghiệm, báo cáo hình ảnh, báo cáo bệnh lý, ghi chú lâm sàng, v.v. Chúng tôi hỗ trợ PDF, hình ảnh (JPG, PNG) và các định dạng tài liệu phổ biến.",
        },
        {
          category: "documents",
          question: "Polaris xử lý tài liệu của tôi như thế nào?",
          answer:
            "AI của chúng tôi phân tích các tài liệu bạn đã tải lên để trích xuất thông tin quan trọng như dấu ấn sinh học, chẩn đoán và chi tiết điều trị. Thông tin này được sắp xếp vào dòng thời gian sức khỏe của bạn để dễ dàng tham khảo.",
        },
        {
          category: "caregivers",
          question: "Làm cách nào để mời người chăm sóc vào tài khoản của tôi?",
          answer:
            "Truy cập bảng điều khiển của bạn, chuyển đến phần Người chăm sóc và nhấp vào 'Mời người chăm sóc'. Nhập địa chỉ email của họ và chọn cấp độ quyền của họ. Họ sẽ nhận được một lời mời tham gia nhóm chăm sóc của bạn.",
        },
        {
          category: "caregivers",
          question: "Tôi có thể cấp những quyền nào cho người chăm sóc?",
          answer:
            "Bạn có thể cấp quyền truy cập chỉ xem (để xem hồ sơ của bạn) sau hoặc quyền quản lý (để tải tài liệu lên và quản lý nhiệm vụ). Bạn kiểm soát chính xác những gì mỗi người chăm sóc có thể xem và thực hiện.",
        },
        {
          category: "aiFeatures",
          question: "Polaris cung cấp những tính năng AI nào?",
          answer:
            "Polaris sử dụng AI để trích xuất thông tin từ tài liệu, khớp các hướng dẫn lâm sàng, tìm các thử nghiệm lâm sàng có liên quan, cung cấp ý kiến thứ hai và trả lời các câu hỏi về hồ sơ sức khỏe của bạn thông qua trợ lý AI của chúng tôi.",
        },
        {
          category: "aiFeatures",
          question: "Phân tích AI chính xác đến mức nào?",
          answer:
            "Mặc dù AI của chúng tôi có khả năng rất cao, nhưng nó được thiết kế để hỗ trợ chứ không thay thế các chuyên gia y tế. Luôn xác minh các thông tin chi tiết do AI tạo ra với nhà cung cấp dịch vụ chăm sóc sức khỏe của bạn và hồ sơ y tế gốc.",
        },
        {
          category: "privacy",
          question: "Dữ liệu sức khỏe của tôi được bảo vệ như thế nào?",
          answer:
            "Chúng tôi sử dụng các biện pháp bảo mật hàng đầu trong ngành bao gồm mã hóa khi lưu trữ và khi truyền tải, kiểm soát truy cập dựa trên vai trò và ghi nhật ký kiểm tra toàn diện. Dữ liệu của bạn không bao giờ được bán hoặc chia sẻ cho mục đích tiếp thị.",
        },
        {
          category: "privacy",
          question: "Who can see my health information?",
          answer:
            "Chỉ bạn và những người chăm sóc mà bạn mời rõ ràng mới có thể truy cập thông tin sức khỏe của mình. Bạn có toàn quyền kiểm soát các quyền và có thể thu hồi quyền truy cập bất cứ lúc nào.",
        },
        {
          category: "account",
          question: "Làm cách nào để xóa tài khoản của tôi?",
          answer:
            "Bạn có thể xóa tài khoản của mình từ trang Cài đặt. Thao tác này sẽ xóa vĩnh viễn dữ liệu của bạn khỏi hệ thống của chúng tôi, tùy thuộc vào bất kỳ yêu cầu lưu giữ pháp lý nào.",
        },
        {
          category: "account",
          question: "Tôi có thể xuất dữ liệu của mình không?",
          answer:
            "Có, bạn có thể xuất hồ sơ và dữ liệu sức khỏe của mình từ trang Cài đặt. Chúng tôi hỗ trợ nhiều định dạng xuất khác nhau để đảm bảo bạn luôn có quyền truy cập vào thông tin của mình.",
        },
      ],
      contact: {
        title: "Vẫn cần trợ giúp?",
        description:
          "Nếu bạn không tìm thấy câu trả lời cần thiết, đội ngũ hỗ trợ của chúng tôi luôn sẵn sàng giúp đỡ.",
        button: "Liên hệ hỗ trợ",
      },
    },
    features: {
      meta: {
        title: "Tính năng Nền tảng | {app}",
        description:
          "Khám phá các tính năng quản lý sức khỏe tiên tiến của Polaris, từ trích xuất hồ sơ bằng AI đến đối soát thử nghiệm lâm sàng.",
      },
      hero: {
        title: "Công cụ mạnh mẽ cho sức khỏe tốt hơn",
        description:
          "Polaris kết hợp AI tiên tiến với thiết kế trực quan để giúp bạn và người chăm sóc quản lý mọi khía cạnh trong hành trình chăm sóc sức khỏe.",
      },
      sections: [
        {
          id: "health-records",
          title: "Hồ sơ sức khỏe thông minh",
          description:
            "Chuyển đổi các tài liệu y tế rải rác thành lịch sử sức khỏe có cấu trúc và có thể tìm kiếm.",
          items: [
            {
              title: "Trích xuất AI thông minh",
              description:
                "Tự động trích xuất các chẩn đoán, phương pháp điều trị và ngày báo cáo từ tệp PDF và hình ảnh với độ chính xác cao.",
            },
            {
              title: "Theo dõi chỉ số sinh học",
              description:
                "Trực quan hóa kết quả xét nghiệm theo thời gian với tính năng chuẩn hóa đơn vị tự động và gắn cờ phạm vi tham chiếu.",
            },
            {
              title: "Dòng thời gian hợp nhất",
              description:
                "Xem toàn bộ lịch sử y tế của bạn trong một chế độ xem trình tự thời gian duy nhất được xây dựng lại từ hồ sơ của bạn.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "Hỗ trợ quyết định lâm sàng",
          description:
            "Tận dụng AI tiên tiến để hiểu chẩn đoán của bạn và khám phá các lựa chọn điều trị.",
          items: [
            {
              title: "Đối soát hướng dẫn NCCN",
              description:
                "Xem hồ sơ của bạn phù hợp như thế nào với các phác đồ chăm sóc tiêu chuẩn từ Mạng lưới Ung thư Toàn diện Quốc gia (NCCN).",
            },
            {
              title: "Hội đồng khối u phân tử",
              description:
                "Phân tích sâu các báo cáo bệnh lý và di truyền kết hợp với Google Search để cập nhật các nghiên cứu mới nhất.",
            },
            {
              title: "Ý kiến thứ hai từ AI",
              description:
                "Nhận bản đánh giá toàn diện về hồ sơ của bạn để xác định các thông tin bị bỏ sót hoặc các lựa chọn thay thế.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "Hợp tác đội ngũ chăm sóc",
          description:
            "Giữ kết nối với những người quan trọng nhất trong hành trình chăm sóc sức khỏe của bạn.",
          items: [
            {
              title: "Nhắn tin an toàn",
              description:
                "Trò chuyện theo luồng trong cổng thông tin với nhóm chăm sóc được bạn cho phép; thông báo email không chứa nội dung tin nhắn.",
            },
            {
              title: "Vòng kết nối chăm sóc",
              description:
                "Mời gia đình và bạn bè xem hồ sơ, quản lý công việc và phối hợp chăm sóc trong thời gian thực.",
            },
            {
              title: "Phối hợp công việc",
              description:
                "Chia sẻ lời nhắc thuốc, theo dõi cuộc hẹn và các kế hoạch chăm sóc được phối hợp.",
            },
          ],
        },
        {
          id: "research",
          title: "Nghiên cứu & Thử nghiệm",
          description:
            "Tiếp cận những tiến bộ y tế mới nhất và các cơ hội nghiên cứu lâm sàng.",
          items: [
            {
              title: "Đối soát thử nghiệm",
              description:
                "Sàng lọc tự động với ClinicalTrials.gov để tìm các thử nghiệm nghiên cứu phù hợp với hồ sơ của bạn.",
            },
            {
              title: "Tìm kiếm chuyên sâu",
              description:
                "Quy trình nghiên cứu dựa trên tác nhân giúp tổng hợp các tài liệu y khoa để trả lời các câu hỏi sức khỏe phức tạp.",
            },
            {
              title: "Chương trình phần thưởng",
              description:
                "Đóng góp dữ liệu đã ẩn danh cho nghiên cứu và nhận phần thưởng trong khi giúp thúc đẩy khoa học y tế.",
            },
          ],
        },
      ],
      security: {
        title: "Bảo mật bạn có thể tin tưởng",
        description:
          "Dữ liệu sức khỏe của bạn rất nhạy cảm và chúng tôi xử lý chúng với các tiêu chuẩn bảo vệ cao nhất.",
        items: [
          {
            title: "Loại bỏ PHI",
            description:
              "Tự động loại bỏ các thông tin nhận dạng cá nhân trong quá trình xử lý bằng AI để bảo vệ quyền riêng tư của bạn.",
          },
          {
            title: "Mã hóa",
            description:
              "TLS bảo vệ dữ liệu khi truyền qua mạng; bảo vệ lưu trữ phụ thuộc vào hạ tầng được cấu hình và phải được xác thực cho từng triển khai.",
          },
          {
            title: "Nhật ký kiểm tra đầy đủ",
            description:
              "Theo dõi minh bạch mọi lần truy cập và sửa đổi đối với hồ sơ sức khỏe của bạn.",
          },
        ],
      },
      cta: {
        title: "Sẵn sàng để làm chủ sức khỏe?",
        description:
          "Tham gia cùng hàng ngàn bệnh nhân và người chăm sóc đang sử dụng Polaris để tự tin định hướng hành trình y tế.",
        button: "Bắt đầu ngay",
      },
    },
    pricing: {
      meta: {
        title: "Bảng giá | {app}",
        description:
          "Xem chính xác số tín dụng mà Polaris tính phí cho các tính năng AI cơ bản và nâng cao.",
      },
      hero: {
        badge: "Bảng giá tín dụng",
        title: "Chi phí tín dụng rõ ràng cho mọi tính năng",
        description:
          "Biết trước số tiền bạn sẽ bị tính phí trước khi chạy các quy trình làm việc AI cơ bản hoặc nâng cao.",
      },
      summary: {
        title: "Giá trị tín dụng",
        pricePerCreditTemplate: "1 tín dụng = {price}",
        advancedRunTemplate: "{credits} tín dụng (chạy nâng cao) = {price}",
        bullets: {
          cached: "Xem kết quả đã lưu trong bộ nhớ cache luôn miễn phí",
          refund: "Hoàn tiền đầy đủ nếu phân tích thất bại",
          neverExpire: "Tín dụng đã mua không bao giờ hết hạn",
        },
      },
      labels: {
        credits: {
          singular: "1 tín dụng",
          pluralTemplate: "{count} tín dụng",
        },
        estimatedCostTemplate: "Chi phí ước tính: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "Tính năng cơ bản",
          description:
            "Các quy trình thu thập cốt lõi giúp sắp xếp hồ sơ của bạn để phân tích.",
          items: {
            documentUpload: {
              title: "Tải lên và xử lý tài liệu",
              description:
                "Tính phí một lần cho mỗi tài liệu được tải lên khi bắt đầu trích xuất AI.",
              unit: "mỗi tài liệu",
            },
          },
        },
        advanced: {
          title: "Tính năng nâng cao",
          description:
            "Các dịch vụ AI với ngữ cảnh cao hơn cho việc lập kế hoạch chăm sóc và quyết định nghiên cứu.",
          items: {
            guidelineAnalysis: {
              title: "Phân tích hướng dẫn",
              description:
                "Thực hiện diễn giải hướng dẫn từ hồ sơ mới nhất của bạn.",
              unit: "mỗi lần chạy",
            },
            guidelineSuggestions: {
              title: "Gợi ý hướng dẫn",
              description:
                "Tạo các gợi ý bước tiếp theo do AI hỗ trợ từ hồ sơ của bạn.",
              unit: "mỗi lần chạy",
            },
            secondOpinion: {
              title: "Ý kiến thứ hai",
              description:
                "Tạo một bản tóm tắt ý kiến thứ hai cho kế hoạch chăm sóc hiện tại của bạn.",
              unit: "mỗi báo cáo",
            },
            trialMatching: {
              title: "Khớp hoặc đánh giá thử nghiệm lâm sàng",
              description:
                "Tìm kiếm các thử nghiệm phù hợp và đánh giá mức độ phù hợp cho một thử nghiệm đã chọn.",
              unit: "mỗi lần chạy",
            },
            deepSearch: {
              title: "Deep Search",
              description:
                "Thực hiện nghiên cứu y khoa đa bước thông qua hồ sơ và bằng chứng.",
              unit: "mỗi báo cáo",
            },
            molecularTumorBoard: {
              title: "Hội đồng Khối u Phân tử",
              description: "Tạo báo cáo giải thích bệnh lý phân tử.",
              unit: "mỗi báo cáo",
            },
          },
        },
      },
      cta: {
        title: "Sẵn sàng bắt đầu?",
        description:
          "Tạo tài khoản để sử dụng tín dụng dùng thử trước, sau đó thêm nhiều hơn bất cứ lúc nào.",
        primary: "Bắt đầu",
        secondary: "Liên hệ hỗ trợ",
      },
    },
  },
};

Object.assign(vi.common!.actions!, {
  sort: "Sắp xếp",
});

Object.assign(vi.common!.patientContextSnapshot!.headings!, {
  patientDemographics: "## Thông tin nhân khẩu học của bệnh nhân",
  clinicalEntities: "## Thực thể lâm sàng (từ tài liệu)",
});

Object.assign(vi.common!.patientContextSnapshot!.tables!.biomarkers!.headers!, {
  range: "Khoảng",
});

vi.common!.patientContextSnapshot!.profile = {
  primaryDiagnosis: "Chẩn đoán chính",
  stage: "Giai đoạn",
  dateOfBirth: "Ngày sinh",
  careFacility: "Cơ sở điều trị",
  oncologyLead: "Bác sĩ ung bướu phụ trách",
};

vi.common!.patientContextSnapshot!.entities = {
  diagnoses: "Chẩn đoán",
  treatments: "Điều trị",
  medications: "Thuốc",
};

vi.common!.patientContextSnapshot!.labels = {
  clinicalImplications: "Hàm ý lâm sàng",
};

Object.assign(vi.validation!.patientInsights!, {
  valueTooLong: "Giá trị quá dài (tối đa 500 ký tự).",
  idRequired: "ID là bắt buộc.",
  eventTypeInvalid: "Chọn loại sự kiện hợp lệ.",
  titleRequired: "Tiêu đề là bắt buộc.",
  titleTooLong: "Tiêu đề quá dài (tối đa 200 ký tự).",
  descriptionTooLong: "Mô tả quá dài (tối đa 1000 ký tự).",
});

Object.assign(vi.admin!.caregivers!, {
  professional: "Chuyên gia",
  professionalBadge: "Pro",
  notProfessional: "Không chuyên gia",
});

Object.assign(vi.admin!.caregivers!.detail!, {
  professionalLabel: "Gói thành viên",
  professionalGrantedByTemplate: "Do {name} cấp vào {date}",
});

Object.assign(vi.admin!.caregivers!.edit!, {
  professionalMembership: "Gói thành viên chuyên gia",
  professionalMembershipDescription:
    "Cấp quyền truy cập vào các công cụ chuyên gia độc quyền (Xuất HIS/EMR và Báo cáo Giáo dục Bệnh nhân).",
});

Object.assign(vi.admin!.caregivers!.table!.columns!, {
  professional: "Chuyên gia",
});

vi.admin!.caregivers!.table!.filters = {
  professional: "Chuyên gia",
  professionalBadge: "Pro",
  notProfessional: "Không chuyên gia",
};

Object.assign(vi.dashboard!.explore!, {
  hisExport: "Dữ liệu lâm sàng cho EMR",
  hisExportDescription:
    "Tạo dữ liệu lâm sàng có cấu trúc và ghi chú tường thuật cho hệ thống HIS/EMR.",
  hisExportRequiresGuideline:
    "Hãy chạy phân tích hướng dẫn trước để bật tính năng này.",
  hisExportGuidelineDate: "Dựa trên phân tích hướng dẫn từ {date}",
  patientEducation: "Báo cáo Giáo dục Bệnh nhân",
  patientEducationDescription:
    "Tạo báo cáo ngôn ngữ dễ hiểu để bệnh nhân mang về nhà.",
  proFeatureCost: "{credits} tín dụng",
  copyToClipboard: "Sao chép vào bảng tạm",
  copiedToClipboard: "Đã sao chép!",
  downloadPdf: "Tải PDF",
});

vi.dashboard!.explore!.hisExportFields = {
  diagnosis: "Chẩn đoán",
  staging: "Giai đoạn",
  treatmentPlan: "Kế hoạch điều trị",
  medications: "Thuốc",
  biomarkers: "Chỉ dấu sinh học",
  narrative: "Tường thuật",
};

Object.assign(vi.dashboard!.documents!.detail!.tabs!, {
  summary: "Tóm tắt",
});

vi.dashboard!.trials!.matching!.progressPhases = {
  waiting: "Đang chuẩn bị yêu cầu ghép của bạn…",
  searching: "Đang tìm các nghiên cứu phù hợp trên ClinicalTrials.gov…",
  analyzing: "Đang phân tích {count} thử nghiệm theo hồ sơ của bạn…",
  saving: "Đang hoàn tất kết quả…",
  done: "Đã ghép xong.",
  error: "Đã xảy ra lỗi khi ghép.",
};

vi.supportWorkspace!.summary!.messages!.unreadTemplate =
  "{count} tin nhắn{suffix} chưa đọc đang chờ phản hồi.";

vi.dashboard!.selfReports!.page!.countTemplate = "Tìm thấy {count} báo cáo{s}";
vi.dashboard!.trials!.grouping!.trialCount = "{count} thử nghiệm lâm sàng{s}";
vi.dashboard!.trials!.payment!.availableCredits = "Hiện có {count} tín dụng{s}";
vi.dashboard!.trials!.payment!.freeRunsLeft =
  "Còn {runs} tín dụng{s_runs} miễn phí ({credits} tín dụng{s} dùng thử)";
vi.dashboard!.secondOpinionPage!.credits!.availableBalance =
  "{balance} tín dụng{s} khả dụng";
vi.dashboard!.secondOpinionPage!.credits!.freeTrialRemaining =
  "Còn {remaining} tín dụng{s_runs} miễn phí ({total} tín dụng{s_credits} dùng thử miễn phí)";
vi.dashboard!.deepSearch!.credits!.available = "{count} tín dụng{s} khả dụng";
vi.dashboard!.deepSearch!.credits!.freeTrial =
  "Còn {runs} tín dụng{s_runs} miễn phí ({credits} tín dụng{s_credits} dùng thử miễn phí)";

vi.staticPages!.help!.faqs![10] = {
  ...vi.staticPages!.help!.faqs![10]!,
  question: "Ai có thể xem thông tin sức khỏe của tôi?",
};

vi.staticPages!.pricing!.tiers!.advanced!.items!.deepSearch!.title =
  "Tìm kiếm chuyên sâu";

// Lab result document intelligence copy.
Object.assign(vi.common!.patientContextSnapshot!.headings!, {
  labResults: "## Kết quả xét nghiệm",
  cancerBiomarkers: "## Dấu ấn ung thư",
});

vi.common!.patientContextSnapshot!.tables!.labResults = {
  headers: {
    test: "Xét nghiệm",
    value: "Giá trị",
    range: "Khoảng",
    category: "Nhóm",
    relevance: "Mức liên quan",
    flagged: "Được đánh dấu",
    observed: "Ngày ghi nhận",
  },
};

Object.assign(vi.dashboard!.biomarkers!.header!, {
  showingTemplate:
    "Đang hiển thị {results} kết quả · {readings} lần ghi · {flagged} lần bất thường",
});

Object.assign(vi.dashboard!.biomarkers!.table!, {
  test: "Xét nghiệm",
});

Object.assign(vi.dashboard!.biomarkers!.assistantSummary!, {
  emptyNoNumeric:
    "Không có xu hướng kết quả xét nghiệm dạng số để hiển thị. Thêm một giá trị xét nghiệm có số để xem xu hướng.",
  emptyNoReadings:
    "Chưa ghi nhận kết quả xét nghiệm nào. Thêm giá trị xét nghiệm đầu tiên để trợ lý hiển thị xu hướng và cảnh báo.",
  flaggedOneTemplate:
    "Polaris đã đánh dấu 1 kết quả xét nghiệm. {biomarker} đo được {value}{unit}{dateLabel}.",
  flaggedManyTemplate:
    "Polaris đã đánh dấu {count} kết quả xét nghiệm. {biomarker} đo được {value}{unit}{dateLabel}.",
  inRangeOneTemplate:
    "Kết quả xét nghiệm này đang trong khoảng. {biomarker} mới nhất được ghi nhận là {value}{unit}{dateLabel}.",
  inRangeManyTemplate:
    "Tất cả {count} kết quả xét nghiệm dạng số đang trong khoảng. {biomarker} mới nhất được ghi nhận là {value}{unit}{dateLabel}.",
});

Object.assign(vi.dashboard!.biomarkers!.dialog!, {
  title: "Thêm kết quả xét nghiệm",
  description:
    "Ghi lại kết quả xét nghiệm để cập nhật xu hướng và so sánh với khoảng tham chiếu.",
});

Object.assign(vi.dashboard!.biomarkers!.dialog!.form!, {
  biomarkerLabel: "Xét nghiệm",
  biomarkerPlaceholder: "ví dụ: Hemoglobin hoặc CA 125",
});

Object.assign(vi.dashboard!.biomarkers!.toasts!, {
  saved: "Đã lưu kết quả xét nghiệm.",
  saveError: "Không thể lưu kết quả xét nghiệm này. Hãy thử lại.",
});

Object.assign(vi.dashboard!.biomarkers!.categories!, {
  needsAttention: {
    title: "Cần chú ý",
    description:
      "Kết quả xét nghiệm ngoài khoảng tham chiếu hoặc được đánh dấu bất thường.",
  },
  cancerBiomarkers: {
    title: "Dấu ấn ung thư",
    description:
      "Dấu ấn khối u, xét nghiệm phân tử và các kết quả liên quan đến ung thư.",
  },
  treatmentMonitoring: {
    title: "Theo dõi điều trị",
    description:
      "Các xét nghiệm dùng để theo dõi an toàn và đáp ứng trong quá trình điều trị ung thư.",
  },
  otherRelevant: {
    title: "Kết quả liên quan khác",
    description:
      "Các kết quả xét nghiệm khác có thể ảnh hưởng đến kế hoạch chăm sóc hoặc tái khám.",
  },
});

vi.common!.accessibility = {
  skipToMainContent: "Chuyển đến nội dung chính",
};
vi.validation!.patientInsights!.unitRequired =
  "Kết quả dạng số phải có đơn vị.";
Object.assign(vi.supportWorkspace!.biomarkers!.table!.status!, {
  notAssessed: "Chưa đánh giá",
  qualitative: "Định tính",
});
vi.dashboard!.explore!.hisExportUnavailable =
  "Chưa khả dụng cho đến khi có kiểm soát xác minh nguồn và bác sĩ có giấy phép xem xét.";
vi.dashboard!.assistant!.reliability = {
  inputLabel: "Nhắn tin cho trợ lý sức khỏe AI",
  retry: "Thử lại",
  stop: "Dừng",
  incompleteResponse:
    "Phản hồi bị gián đoạn và có thể chưa đầy đủ. Hãy xem xét kỹ hoặc thử lại.",
  safetyNotice:
    "Polaris là trợ lý AI, không phải bác sĩ, và cuộc trò chuyện này không được giám sát. Không dùng cho trường hợp khẩn cấp. Nếu có thể là tình huống khẩn cấp, hãy liên hệ dịch vụ cấp cứu địa phương ngay.",
};
vi.dashboard!.selfReports!.safetyNotice =
  "Polaris hoặc nhóm chăm sóc không theo dõi liên tục các ghi chú này. Không dùng cho trường hợp khẩn cấp. Nếu triệu chứng có thể khẩn cấp, hãy liên hệ dịch vụ cấp cứu địa phương hoặc nhóm ung bướu trực ngay.";
vi.dashboard!.selfReports!.dialog!.urgent = {
  title: "Nhận trợ giúp khẩn cấp ngay",
  acknowledge: "Tôi hiểu",
};
vi.dashboard!.marketplace!.toasts!.exports!.releaseNotApproved =
  "Xuất dữ liệu nghiên cứu đang tạm dừng cho đến khi hoàn tất xác thực khử nhận dạng độc lập và xem xét phát hành.";
Object.assign(vi.dashboard!.biomarkers!.assistantSummary!, {
  notAssessedOneTemplate:
    "Nguồn không cung cấp khoảng tham chiếu, vì vậy Polaris không đánh giá {biomarker} có nằm trong khoảng hay không. Giá trị mới nhất: {value}{unit}{dateLabel}.",
  notAssessedManyTemplate:
    "Nguồn không cung cấp khoảng tham chiếu cho {count} kết quả, vì vậy Polaris không đánh giá chúng có nằm trong khoảng hay không. {biomarker} mới nhất: {value}{unit}{dateLabel}.",
});
Object.assign(vi.dashboard!.biomarkers!.status!, {
  notAssessed: "Chưa đánh giá",
  notAssessedHelper: "Nguồn không cung cấp khoảng tham chiếu",
  flagged: "Nguồn đánh dấu",
  flaggedHelper: "Nguồn đánh dấu kết quả này là bất thường",
});
Object.assign(vi.dashboard!.explore!.runAll!, {
  verificationReminder: {
    title: "Kiểm tra thông tin đã trích xuất",
    description:
      "Thông tin do AI trích xuất có thể thiếu hoặc không chính xác. Hãy đối chiếu với hồ sơ gốc trước khi sử dụng các phân tích này.",
  },
});

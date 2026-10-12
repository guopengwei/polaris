import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { viAttention, viUserNav } from "../workspace-copy/vi";

export const vi: TranslationDictionary = {
  attention: viAttention,
  languageName: "Tiếng Việt",
  common: {
    home: "Trang chủ",
    accessibility: {
      skipToMainContent: "Chuyển đến nội dung chính",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "Khuyến nghị dự phòng dựa trên sự trùng khớp từ khóa trong tóm tắt bệnh nhân.",
      guidelineRelevanceUnknown:
        "Không thể xác định mức độ liên quan từ tóm tắt bệnh nhân.",
      manualReviewRequired: "Yêu cầu xem xét thủ công.",
      manualReviewRequiredTemplate: "Yêu cầu xem xét thủ công: {reasons}",
      eligibilityUnavailable: "Không thể tự động đánh giá tính đủ điều kiện.",
      rationaleUnavailable: "Không có lý do nào được cung cấp.",
      trialSiteVerificationTemplate:
        "Địa điểm thử nghiệm phải xác minh: {criterion}",
    },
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
        generated: "Được tạo",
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
      caregiver_support: "Người chăm sóc",
      caregiver_family_doctor: "Bác sĩ gia đình",
      caregiver_oncologist: "Bác sĩ ung bướu",
      apply_as_clinician: "Đăng ký với vai trò bác sĩ lâm sàng",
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
      sort: "Sắp xếp",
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
        title: "Gửi báo cáo PDF qua email",
        description:
          "Gửi một bản sao bảo mật của báo cáo PDF này đến địa chỉ email.",
        emailLabel: "Email người nhận",
        emailPlaceholder: "doctor@example.com",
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
    localeAvailability: {
      title: "Tính khả dụng của ngôn ngữ",
      unavailableTemplate:
        "{language} được lưu làm ngôn ngữ ưa thích của bạn nhưng hiện chưa khả dụng. Polaris đang hiển thị toàn bộ trải nghiệm bằng tiếng Anh cho đến khi các bản dịch được xem xét.",
      unsupportedTemplate:
        'Ngôn ngữ được yêu cầu "{language}" không được hỗ trợ. Polaris đang hiển thị toàn bộ trải nghiệm bằng tiếng Anh.',
      dictionaryLoadFailed:
        "Không thể tải ngôn ngữ đã chọn. Polaris đang hiển thị toàn bộ trải nghiệm bằng tiếng Anh và đã ghi nhận sự cố này.",
      emailNoticeTemplate:
        "Tùy chọn ngôn ngữ đã lưu của bạn là {language}. Tin nhắn này hiển thị bằng tiếng Anh vì ngôn ngữ đó hiện chưa khả dụng.",
      pdfOriginalArtifactNoticeTemplate:
        "{language} đã được yêu cầu, nhưng ngôn ngữ đó hiện chưa khả dụng. Các nhãn bao ngoài hiển thị bằng tiếng Anh. Phần nội dung báo cáo bên dưới là tài liệu gốc được lưu trữ và chưa được dịch.",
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
      tagline: "Trao quyền cho bệnh nhân",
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
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "Yêu cầu mã định danh bệnh nhân",
      assessmentIdentifierRequired: "Yêu cầu mã định danh đánh giá",
      methodNotAllowed: "Phương thức không được phép",
      applicationJsonRequired: "Yêu cầu request dạng application/json",
      invalidGenerationInput: "Dữ liệu đầu vào tạo đánh giá không hợp lệ",
      assessmentAlreadyExists: "Đánh giá đã tồn tại",
      clinicianAuthorizationRequired: "Yêu cầu ủy quyền từ bác sĩ lâm sàng",
      dispositionFieldsRequired:
        "Bắt buộc có quyết định xử lý, lý do và idempotency key",
      validCorrectionRequired: "Yêu cầu payload hiệu chỉnh hợp lệ",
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
        patientDemographics: "## Thông tin nhân khẩu học của bệnh nhân",
        clinicalEntities: "## Thực thể lâm sàng (từ tài liệu)",
        documentSummaries: "## Tóm tắt tài liệu",
        selfReports: "## Tự báo cáo",
        labResults: "## Kết quả xét nghiệm",
        cancerBiomarkers: "## Dấu ấn ung thư",
        biomarkers: "## Dấu ấn sinh học",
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
            biomarker: "Dấu ấn sinh học",
            value: "Giá trị",
            range: "Khoảng",
            flagged: "Đánh dấu",
            observed: "Ngày quan sát",
          },
        },
        labResults: {
          headers: {
            test: "Xét nghiệm",
            value: "Giá trị",
            range: "Khoảng",
            category: "Nhóm",
            relevance: "Mức liên quan",
            flagged: "Được đánh dấu",
            observed: "Ngày ghi nhận",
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
        unknownBiomarker: "Dấu ấn sinh học không rõ",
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
      profile: {
        primaryDiagnosis: "Chẩn đoán chính",
        stage: "Giai đoạn",
        dateOfBirth: "Ngày sinh",
        careFacility: "Cơ sở điều trị",
        oncologyLead: "Bác sĩ ung bướu phụ trách",
      },
      entities: {
        diagnoses: "Chẩn đoán",
        treatments: "Điều trị",
        medications: "Thuốc",
      },
      labels: {
        clinicalImplications: "Ý nghĩa lâm sàng",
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
      heading: "Phím tắt",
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
    sidebar: {
      title: "Thanh bên",
      mobileDescription: "Hiển thị thanh bên trên di động.",
      toggleLabel: "Chuyển đổi thanh bên",
    },
    workspace: {
      viewModeLegend: "Chế độ xem không gian làm việc",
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
    brand: {
      polarisIconAlt: "Biểu tượng Polaris",
      polarisWordmarkAlt: "Logo chữ Polaris",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Tên",
      email: "Email",
      password: "Mật khẩu",
      confirmPassword: "Xác nhận mật khẩu",
      description: "Mô tả",
    },
    search: {
      quickPlaceholder: "Tìm kiếm nhanh…",
      recent: "Gần đây",
    },
    commandPalette: {
      title: "Bảng lệnh",
      description: "Tìm lệnh để chạy…",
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
          "Hỏi trợ lý về tóm tắt, các bước tiếp theo hoặc nội dung theo dõi…",
        placeholderGeneric: "Bạn muốn biết gì?",
      },
      toasts: {
        sendFailed: "Không thể gửi tin nhắn. Vui lòng thử lại.",
        selectConversation:
          "Vui lòng chọn một cuộc hội thoại trước khi gửi tin nhắn.",
        waitStreaming: "Vui lòng đợi phản hồi hiện tại hoàn tất.",
      },
      stats: {
        online: "Trực tuyến & Sẵn sàng",
        idle: "Đang chờ",
        prompts: "Câu hỏi",
        responses: "Phản hồi",
        thisWeek: "tuần này",
        flagged: "Đã đánh dấu",
        biomarkers: "dấu ấn sinh học",
        latestDoc: "Tài liệu mới nhất:",
        untitled: "Chưa có tiêu đề",
        nextEvent: "Sự kiện tiếp theo:",
        onDate: "vào ngày",
      },
      empty: {
        title: "Bắt đầu cuộc trò chuyện",
        description:
          "Bạn có thể hỏi về tài liệu y tế, chuẩn bị cho buổi khám sắp tới, hoặc yêu cầu tóm tắt thông tin cho người chăm sóc. Trợ lý AI luôn sẵn sàng hỗ trợ bạn từng bước một.",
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
      badge: "Nắm bắt mọi thông tin bạn cần",
      title: "Phân tích Lâm sàng Cá nhân hóa dựa trên AI",
      highlight:
        "Quyết định của bạn, được tiếp sức bởi sự hỗ trợ của chúng tôi.",
      description:
        "Polaris giúp bệnh nhân và gia đình sắp xếp hồ sơ, hiểu hướng dẫn chăm sóc, tìm thử nghiệm lâm sàng và làm việc với người chăm sóc có thể thực hiện các đánh giá nâng cao như Ý kiến thứ hai, Nghiên cứu chuyên sâu và Hội đồng u bướu phân tử.",
      primaryCta: "Bắt đầu Hành trình của Bạn",
      secondaryCta: "Tìm hiểu cách chúng tôi hỗ trợ",
      trustBadges: [
        "Bắt đầu miễn phí",
        "Tín dụng miễn phí khi đăng ký",
        "Kiểm soát quyền riêng tư và bảo mật với lựa chọn sử dụng dữ liệu minh bạch",
        "Đóng góp R&D tự nguyện (có thể nhận thù lao)",
      ],
    },
    patients: {
      badge: "Dành cho Bệnh nhân & Gia đình",
      heading: "Bắt đầu với các công cụ bệnh nhân có thể dùng trực tiếp.",
      description:
        "Bệnh nhân có lộ trình rõ ràng hơn qua hướng dẫn chăm sóc, kết nối thử nghiệm lâm sàng và các chương trình đóng góp nghiên cứu tự nguyện. Các công cụ đánh giá lâm sàng nâng cao vẫn có sẵn thông qua người chăm sóc được mời.",
      cta: "Bắt đầu hành trình bệnh nhân của bạn",
      features: {
        aiCompanion: {
          title: "Hướng dẫn chăm sóc",
          description:
            "Đối chiếu hồ sơ của bạn với các lộ trình hướng dẫn dựa trên bằng chứng, xem thông tin nào đã được sử dụng và chuyển kết quả thành câu hỏi cho đội ngũ chăm sóc của bạn.",
        },
        supportTeam: {
          title: "Thử nghiệm lâm sàng",
          description:
            "Tìm các nghiên cứu đang tuyển có thể liên quan đến chẩn đoán, dấu ấn sinh học, địa điểm và lịch sử điều trị của bạn, rồi cùng bác sĩ xem triển vọng sàng lọc và các tiêu chí cần trung tâm thử nghiệm xác minh.",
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
            "So sánh chẩn đoán, dấu ấn sinh học, vị trí và lịch sử điều trị của bệnh nhân với các nghiên cứu đang tuyển, sau đó cùng nhóm lâm sàng xem xét mức độ liên quan lâm sàng, triển vọng sàng lọc và các tiêu chí cần trung tâm thử nghiệm xác minh.",
        },
      },
    },
    howItWorks: {
      heading: "Bắt đầu thật đơn giản",
      description:
        "Không cần thiết lập hay đào tạo phức tạp. Chỉ vài bước đơn giản để bắt đầu phối hợp chăm sóc.",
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
            "Bắt đầu tải lên tài liệu, theo dõi triệu chứng, nhắn tin bảo mật và nhận những thông tin chi tiết hữu ích từ AI.",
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
            "Bạn có thể cấp quyền truy cập chỉ xem (để xem hồ sơ của bạn) hoặc quyền quản lý (để tải tài liệu lên và quản lý nhiệm vụ). Bạn kiểm soát chính xác những gì mỗi người chăm sóc có thể xem và thực hiện.",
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
          question: "Ai có thể xem thông tin sức khỏe của tôi?",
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
                "Tự động trích xuất các chẩn đoán, phương pháp điều trị và ngày báo cáo từ tệp PDF và hình ảnh vào các trường có cấu trúc để xem xét.",
            },
            {
              title: "Theo dõi dấu ấn sinh học",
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
                "Xem hồ sơ của bạn phù hợp như thế nào với các phác đồ điều trị tiêu chuẩn từ National Comprehensive Cancer Network.",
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
              title: "Nhắn tin kiểm soát quyền truy cập",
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
                "Đóng góp dữ liệu đã khử định danh cho nghiên cứu và nhận phần thưởng trong khi giúp thúc đẩy khoa học y tế.",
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
            title: "Kiểm soát xử lý AI",
            description:
              "Tính năng xử lý tài liệu bằng AI bên ngoài bị tắt trừ khi bản triển khai đã phê duyệt rõ ràng các biện pháp kiểm soát nhà cung cấp và quyền riêng tư.",
          },
          {
            title: "Mã hóa",
            description:
              "TLS bảo vệ dữ liệu khi truyền qua mạng; bảo vệ lưu trữ phụ thuộc vào hạ tầng được cấu hình và phải được xác thực cho từng triển khai.",
          },
          {
            title: "Nhật ký kiểm tra",
            description:
              "Các hành động lâm sàng được hỗ trợ và nhạy cảm về bảo mật đều được ghi nhật ký; phạm vi kiểm tra cần được xác minh cho từng quy trình được triển khai.",
          },
        ],
      },
      cta: {
        title: "Sẵn sàng để làm chủ sức khỏe?",
        description:
          "Sử dụng Polaris để sắp xếp hồ sơ và chuẩn bị các câu hỏi có dẫn nguồn cho nhóm chăm sóc của bạn.",
        button: "Bắt đầu ngay",
      },
    },
    pricing: {
      meta: {
        title: "Bảng giá | {app}",
        description:
          "Xem rõ Polaris tính bao nhiêu tín dụng cho các tính năng cơ bản và nâng cao.",
      },
      hero: {
        badge: "Giá theo tín dụng",
        title: "Chi phí tín dụng rõ ràng cho từng tính năng",
        description:
          "Biết trước mức phí trước khi chạy các luồng AI cơ bản hoặc nâng cao.",
      },
      summary: {
        title: "Giá trị tín dụng",
        pricePerCreditTemplate: "1 tín dụng = {price}",
        advancedRunTemplate: "{credits} tín dụng (chạy nâng cao) = {price}",
        bullets: {
          cached: "Xem kết quả đã lưu luôn miễn phí",
          refund: "Hoàn tiền 100% nếu phân tích thất bại",
          neverExpire: "Tín dụng đã mua không hết hạn",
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
          description: "Các luồng nhập liệu cốt lõi để sắp xếp hồ sơ của bạn.",
          items: {
            documentUpload: {
              title: "Tải lên và xử lý tài liệu",
              description:
                "Tính phí một lần cho mỗi tài liệu đi vào bước trích xuất AI.",
              unit: "mỗi tài liệu",
            },
          },
        },
        advanced: {
          title: "Tính năng nâng cao",
          description:
            "Dịch vụ AI ngữ cảnh sâu cho lập kế hoạch điều trị và nghiên cứu.",
          items: {
            guidelineAnalysis: {
              title: "Phân tích hướng dẫn",
              description:
                "Chạy diễn giải hướng dẫn từ hồ sơ mới nhất của bạn.",
              unit: "mỗi lượt chạy",
            },
            guidelineSuggestions: {
              title: "Gợi ý theo hướng dẫn",
              description:
                "Tạo gợi ý bước tiếp theo bằng AI theo hồ sơ của bạn.",
              unit: "mỗi lượt chạy",
            },
            secondOpinion: {
              title: "Ý kiến thứ hai",
              description:
                "Tạo bản tóm tắt ý kiến thứ hai cho kế hoạch điều trị hiện tại.",
              unit: "mỗi báo cáo",
            },
            trialMatching: {
              title: "Ghép cặp/đánh giá thử nghiệm lâm sàng",
              description:
                "Ghép thử nghiệm phù hợp và đánh giá mức phù hợp của thử nghiệm đã chọn.",
              unit: "mỗi lượt chạy",
            },
            deepSearch: {
              title: "Tìm kiếm chuyên sâu",
              description:
                "Chạy nghiên cứu y khoa nhiều bước trên hồ sơ và bằng chứng.",
              unit: "mỗi báo cáo",
            },
            molecularTumorBoard: {
              title: "Hội đồng Khối u Phân tử",
              description: "Tạo báo cáo diễn giải bệnh học phân tử.",
              unit: "mỗi báo cáo",
            },
          },
        },
      },
      cta: {
        title: "Sẵn sàng bắt đầu?",
        description:
          "Tạo tài khoản, dùng trước tín dụng dùng thử, rồi nạp thêm bất cứ lúc nào.",
        primary: "Bắt đầu",
        secondary: "Liên hệ hỗ trợ",
      },
    },
  },
  emails: {
    testSubjectTemplate: "Thử nghiệm: {subject}",
    testPlaceholder: "mẫu",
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
        subject: "Nhắc nhở: {title} sẽ đến hạn sau 24 giờ",
        heading: "Công việc sắp đến hạn",
        intro: "Đây là lời nhắc rằng công việc sau đây sẽ đến hạn sau 24 giờ:",
        closing: "Đừng quên hoàn thành công việc này trước thời hạn!",
      },
      dueUrgent: {
        subject: "Khẩn cấp: {title} sẽ đến hạn sau 1 giờ",
        heading: "Nhắc nhở công việc khẩn cấp",
        intro: "Công việc này sẽ đến hạn sau 1 giờ:",
        closing: "Vui lòng hoàn thành công việc này càng sớm càng tốt!",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "Nhắc nhở lịch hẹn: {{title}} vào ngày {{date}}",
        html: "<div><h2>Nhắc nhở lịch hẹn</h2><p>Xin chào {{firstName}},</p><p>Đây là lời nhắc về lịch hẹn sắp tới của bạn.</p><p><strong>{{title}}</strong></p><p>Ngày: {{date}}</p><p>Giờ: {{time}}</p><p>Địa điểm: {{location}}</p><p>Nhà cung cấp dịch vụ: {{provider}}</p></div>",
        text: "Nhắc nhở lịch hẹn\n\nXin chào {{firstName}},\n\n{{title}}\nNgày: {{date}}\nGiờ: {{time}}\nĐịa điểm: {{location}}\nNhà cung cấp dịch vụ: {{provider}}",
      },
      document_uploaded: {
        subject: "Tài liệu mới đã sẵn sàng: {{documentTitle}}",
        html: '<div><h2>Tài liệu mới đã sẵn sàng</h2><p>Xin chào {{firstName}},</p><p>{{documentTitle}} đã được thêm vào hồ sơ sức khỏe của bạn.</p><p>Loại: {{documentType}}</p><p>Ngày tải lên: {{uploadDate}}</p><p>Người tải lên: {{uploadedBy}}</p><p><a href="{{loginUrl}}">Xem tài liệu</a></p></div>',
        text: "Tài liệu mới đã sẵn sàng\n\nXin chào {{firstName}},\n\n{{documentTitle}}\nLoại: {{documentType}}\nNgày tải lên: {{uploadDate}}\nNgười tải lên: {{uploadedBy}}\nXem: {{loginUrl}}",
      },
      biomarker_alert: {
        subject:
          "Cảnh báo dấu ấn sinh học: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>Cảnh báo dấu ấn sinh học</h2><p>Xin chào {{firstName}},</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>Khoảng tham chiếu: {{normalRange}}</p><p>Ngày xét nghiệm: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">Xem kết quả</a></p></div>',
        text: "Cảnh báo dấu ấn sinh học\n\nXin chào {{firstName}},\n\n{{biomarkerName}}: {{value}} {{unit}}\nKhoảng tham chiếu: {{normalRange}}\nNgày xét nghiệm: {{testDate}}\n{{recommendation}}\nXem: {{loginUrl}}",
      },
      weekly_digest: {
        subject: "Bản tóm tắt sức khỏe hàng tuần của bạn - Tuần {{weekOf}}",
        html: '<div><h2>Bản tóm tắt sức khỏe hàng tuần của bạn</h2><p>Xin chào {{firstName}},</p><p>Xem lại hoạt động sức khỏe của bạn trong tuần {{weekOf}}.</p><p><a href="{{dashboardUrl}}">Xem toàn bộ bảng điều khiển</a></p></div>',
        text: "Bản tóm tắt sức khỏe hàng tuần của bạn\n\nXin chào {{firstName}},\n\nXem lại hoạt động sức khỏe của bạn trong tuần {{weekOf}}.\nBảng điều khiển: {{dashboardUrl}}",
      },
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
      emailPlaceholder: "your.email@example.com",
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
      titleTemplate: "Xin chào, {name}! Hãy hoàn tất hồ sơ của bạn.",
      title: "Chào mừng! Hãy thiết lập hồ sơ của bạn.",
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
      required: "Mật khẩu là bắt buộc.",
      minLength: "Mật khẩu phải có ít nhất 8 ký tự.",
      maxLength: "Mật khẩu phải ít hơn 32 ký tự.",
    },
    name: {
      required: "Tên là bắt buộc.",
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
      unitRequired: "Kết quả dạng số phải có đơn vị.",
      valueTooLong: "Giá trị quá dài (tối đa 500 ký tự).",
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
      idRequired: "ID là bắt buộc.",
      eventTypeInvalid: "Chọn loại sự kiện hợp lệ.",
      titleRequired: "Tiêu đề là bắt buộc.",
      titleTooLong: "Tiêu đề quá dài (tối đa 200 ký tự).",
      descriptionTooLong: "Mô tả quá dài (tối đa 1000 ký tự).",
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
    file: {
      required: "Tệp là bắt buộc.",
    },
  },
  todos: {
    title: "Việc cần làm",
    addTask: "Thêm việc mới",
    viewAllTasks: "Xem tất cả công việc",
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
    noTasksFound: "Không tìm thấy công việc nào",
    noTasksFoundDetail: "Hãy thử thay đổi bộ lọc hoặc tạo công việc mới.",
    filters: {
      allTasks: "Tất cả",
      overdue: "Quá hạn",
      dueToday: "Hạn hôm nay",
      thisWeek: "Tuần này",
      completed: "Đã xong",
      allPriorities: "Tất cả độ ưu tiên",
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
      patient: "Bệnh nhân",
      selectPatient: "Chọn bệnh nhân",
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
    },
    item: {
      overdueBy: "Quá hạn",
      due: "Hạn",
      overdueByTemplate: "Quá hạn {distance}",
      dueToday: "Hạn hôm nay",
      dueTemplate: "Hạn {distance}",
    },
    errors: {
      patientRequired: "Bắt buộc chọn bệnh nhân.",
      todoNotFound: "Không tìm thấy công việc.",
      accessDenied: "Từ chối truy cập.",
    },
    apiErrors: {
      todoIdRequired: "Cần có ID công việc.",
    },
  },
  userNav: viUserNav,
  admin: {
    nav: {
      dashboard: "Trang chủ",
      auditLog: "Nhật ký kiểm toán",
      users: "Người dùng",
      patients: "Bệnh nhân",
      caregivers: "Người chăm sóc",
      systemSettings: "Cài đặt hệ thống",
      operations: "Vận hành",
      roles: "Vai trò",
      permissions: "Quyền",
      settings: "Cài đặt",
      cache: "Quản lý bộ nhớ đệm",
    },
    operations: {
      activeJobs: "Công việc đang chạy",
      pendingDispatches: "Lượt điều phối đang chờ",
      failedJobs: "Công việc thất bại",
      pendingEmails: "Email đang chờ",
      deadLetters: "Thông báo lỗi vĩnh viễn",
      activeRuns: "Lượt chạy đang hoạt động",
      releaseState: "Trạng thái phát hành",
      unavailable: "Không khả dụng",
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
        clearExpired: "Xóa các mục đã hết hạn",
        clearAll: "Xóa tất cả",
      },
      dialogs: {
        clearExpired: {
          title: "Xóa các mục đã hết hạn?",
          description: "Xóa các hàng bộ nhớ đệm đã hết hạn.",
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
        "support-email-required": "Cần có email của người chăm sóc.",
        "support-email-not-caregiver":
          "Email đó thuộc tài khoản không phải người chăm sóc.",
        "support-member-create-failed": "Không thể tạo người chăm sóc.",
        "support-connection-already-exists":
          "Người chăm sóc này đã có kết nối.",
        "support-connection-load-failed": "Không thể tải kết nối hỗ trợ.",
        "support-connection-not-found": "Không tìm thấy kết nối hỗ trợ.",
      },
      detail: {
        joinedTemplate: "Đã tham gia {relative}",
        lastUpdatedTemplate: "Cập nhật lần cuối {relative}",
        supportTeamDescription:
          "Quản lý quyền truy cập và lời mời của người chăm sóc.",
        supportTeamEmpty: "Chưa có thành viên hỗ trợ nào.",
        deleteRecord: "Xóa hồ sơ bệnh nhân",
      },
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
        trigger: "Chỉnh sửa hồ sơ",
        title: "Chỉnh sửa bệnh nhân",
        description:
          "Cập nhật thông tin bệnh nhân. Các thay đổi sẽ hiển thị với người chăm sóc của họ ngay lập tức.",
        save: "Lưu thay đổi",
        saving: "Đang lưu…",
        toasts: {
          updated: "Đã cập nhật bệnh nhân.",
          updateFailed: "Không thể cập nhật bệnh nhân.",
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
          preferredTemplate: "Tên thường gọi: {name}",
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
    },
    caregivers: {
      pageTitle: "Người chăm sóc",
      professional: "Chuyên gia",
      professionalBadge: "Pro",
      notProfessional: "Không phải chuyên gia",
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
        professionalLabel: "Gói thành viên",
        professionalGrantedByTemplate: "Do {name} cấp vào {date}",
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
        professionalMembership: "Gói thành viên chuyên gia",
        professionalMembershipDescription:
          "Cấp quyền truy cập vào các công cụ chuyên gia độc quyền (Xuất HIS/EMR và Báo cáo Giáo dục Bệnh nhân).",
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
          professional: "Chuyên gia",
          patients: "Bệnh nhân",
          createdAt: "Ngày tạo",
        },
        filters: {
          professional: "Chuyên gia",
          professionalBadge: "Pro",
          notProfessional: "Không phải chuyên gia",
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
          confirm: "Thu hồi tư cách thành viên",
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
        actions: {
          adjustCredits: "Điều chỉnh tín dụng",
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
      },
      credits: {
        dialog: {
          titleTemplate: "Điều chỉnh tín dụng cho {name}",
          description:
            "Thêm hoặc trừ tín dụng đã mua. Thao tác này không thay đổi tín dụng dùng thử miễn phí.",
          currentBalance: "Số dư hiện tại",
          reservedTemplate: "{count} đã được giữ",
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
        "Giám sát quyền truy cập nền tảng và các hoạt động R&D được kiểm soát từ một không gian làm việc.",
      sectionNavigationLabel: "Các mục bảng điều khiển",
      platformOverview: {
        title: "Tổng quan nền tảng",
        description:
          "Tình trạng tài khoản và quyền truy cập trên toàn Polaris.",
        totalAccounts: {
          title: "Tổng số tài khoản",
          helper: "Tất cả danh tính đã đăng ký trên Polaris",
        },
        patientAccounts: {
          title: "Tài khoản bệnh nhân",
          helper: "Danh tính bệnh nhân và bệnh nhân được quản lý",
        },
        caregiverAccounts: {
          title: "Tài khoản người chăm sóc",
          helper: "Danh tính người hỗ trợ và người chăm sóc lâm sàng",
        },
        restrictedAccounts: {
          title: "Tài khoản bị hạn chế",
          helper: "Các tài khoản cần xem xét quyền truy cập",
        },
      },
      researchOperations: {
        title: "Hoạt động nghiên cứu",
        description:
          "Khối lượng công việc về chiến dịch, chấp thuận, xuất dữ liệu và chi trả.",
      },
      metrics: {
        totalCampaigns: {
          title: "Tổng số chiến dịch",
          helper: "Các chương trình đóng góp R&D đang theo dõi",
        },
        activeConsents: {
          title: "Chấp thuận đang hoạt động",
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
          "Xem trạng thái, tình hình chấp thuận và kích hoạt thanh toán theo chiến dịch.",
        headers: {
          campaign: "Chiến dịch",
          reward: "Phần thưởng",
          consents: "Chấp thuận",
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
        title: "Chấp thuận gần đây",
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
        viewFullLog: "Xem toàn bộ nhật ký kiểm toán",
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
            "Cần có sự chấp thuận của bệnh nhân trước khi xuất dữ liệu chiến dịch.",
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
      confirmations: {
        cancel: "Hủy",
        status: {
          title: "Thay đổi trạng thái chiến dịch?",
          description:
            "Thay đổi {campaign} thành {status}. Thao tác này có thể làm thay đổi việc ghi danh và các hoạt động tiếp theo.",
          confirm: "Thay đổi trạng thái",
        },
        payout: {
          title: "Đưa các khoản chi trả chiến dịch vào hàng đợi?",
          description:
            "Tạo một đợt chi trả cho {campaign} bao gồm {count} phần thưởng đang chờ xử lý.",
          confirm: "Đưa vào hàng đợi chi trả",
        },
        export: {
          title: "Yêu cầu xuất dữ liệu bệnh nhân?",
          description:
            "Xuất các tài liệu đã được chấp thuận, dấu ấn sinh học và dữ liệu dòng thời gian cho {patient} trong {campaign}.",
          confirm: "Yêu cầu xuất dữ liệu",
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
          "Bệnh nhân không có sự chấp thuận đang hoạt động cho chiến dịch này.",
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
        last24Hours: "24 giờ qua",
        uniqueActors: "Tác nhân duy nhất",
        uniquePatients: "Bệnh nhân duy nhất",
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
        titleTemplate: "Mục kiểm toán (tổng cộng {total})",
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
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Không gian hỗ trợ",
      subtitle: {
        caughtUp: "Bạn đã theo kịp mọi thứ.",
        trackingTemplate: "Đang theo dõi {count} bệnh nhân cần chú ý.",
      },
      welcomeTemplate: "Chào mừng bạn quay lại, {name}",
      welcomeFallbackName: "Người chăm sóc",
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
          "Một bệnh nhân hoặc người chăm sóc đã gửi tin nhắn mới chưa được xác nhận.",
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
      preferredNameLabel: "Tên thường gọi",
      preferredNameFallback: "Chưa thiết lập",
      signedInAsLabel: "Đang đăng nhập với",
      signedInAsFallback: "Người chăm sóc",
      primaryDiagnosisLabel: "Chẩn đoán chính",
      primaryDiagnosisFallback: "Chưa được ghi nhận",
      contextPrompt: "Cần thêm ngữ cảnh?",
      manageSupportTeam: "Quản lý nhóm người chăm sóc",
      shortcuts: {
        title: "Phím tắt không gian làm việc",
        description: "Đi nhanh tới các tab và công cụ thường dùng.",
      },
      categories: {
        overview: "Tổng quan",
        care: "Điều phối chăm sóc",
        clinical: "Phân tích lâm sàng",
        aiTools: "Trí tuệ AI",
        settings: "Cài đặt",
        navigation: "Menu không gian làm việc",
        patientWorkspace: "Không gian làm việc của bệnh nhân",
      },
      tabs: {
        summary: "Tóm tắt",
        documents: "Tài liệu",
        messages: "Tin nhắn",
        tasks: "Công việc",
        access: "Quyền truy cập",
        "research-contribution": "Đóng góp nghiên cứu",
        guidelines: "Diễn giải hướng dẫn",
        trials: "Thử nghiệm lâm sàng",
        biomarkers: "Chỉ số sinh học",
        timeline: "Dòng thời gian",
        assistant: "Trợ lý AI",
        "self-reports": "Tự báo cáo",
        "deep-search": "Tìm kiếm sâu",
        "second-opinion": "Ý kiến thứ hai",
        "molecular-tumor-board": "Diễn giải bệnh lý phân tử",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Diễn giải bệnh lý phân tử",
      cardDescription:
        "Xem lại các bản diễn giải bệnh lý phân tử của bệnh nhân.",
      viewOnlyTitle: "Quyền truy cập chỉ xem",
      viewOnlyDescription:
        "Bạn có quyền truy cập chỉ đọc vào các bản diễn giải bệnh lý phân tử của bệnh nhân này. Bạn không thể tạo hoặc làm mới các báo cáo.",
      sourcesTitle: "Báo cáo bắt buộc",
      sourcesDescription:
        "Các báo cáo này phải có sẵn (và được trích xuất) trước khi có thể tạo bản diễn giải.",
      historyTitle: "Lịch sử",
      historyDescription: "Các bản diễn giải bệnh lý phân tử trước đó.",
      empty: "Chưa có bản diễn giải bệnh lý phân tử nào.",
      reportTitle: "Báo cáo",
      reportDescription:
        "Xem trạng thái và bản diễn giải được tạo từ phân tích bệnh lý phân tử mới nhất.",
    },
    assistant: {
      bannerTitle: "Hội thoại Trợ lý AI của bệnh nhân (Chỉ đọc)",
      bannerDescription:
        "Bạn đang xem lịch sử hội thoại với trợ lý AI của bệnh nhân. Người chăm sóc không thể gửi tin nhắn thay mặt bệnh nhân.",
      cardTitle: "Trợ lý AI",
      cardDescription: "Xem hội thoại của bệnh nhân với trợ lý AI.",
      empty: "Bệnh nhân chưa bắt đầu cuộc hội thoại nào với trợ lý AI.",
      sidebarTitle: "Hội thoại",
      threadFallbackTitle: "Hội thoại chưa có tiêu đề",
      startedTemplate: "Bắt đầu {distance}",
      selectThread: "Chọn hội thoại để xem tin nhắn",
      noMessages: "Chưa có tin nhắn trong hội thoại này.",
      readOnlyNote:
        "Đây là chế độ xem chỉ đọc cuộc trò chuyện của bệnh nhân. Người chăm sóc không thể gửi tin nhắn trong luồng này.",
    },
    messages: {
      noThreadTitle: "Luồng tin nhắn",
      noThreadDescription:
        "Chưa có luồng tin nhắn nào với bệnh nhân này. Luồng sẽ được tạo khi bạn gửi tin nhắn đầu tiên.",
      conversationTitleTemplate: "Hội thoại với {name}",
      unreadBadgeTemplate: "{count} chưa đọc",
      emptyState: "Chưa có tin nhắn. Bắt đầu hội thoại bên dưới.",
      senderLabels: {
        patient: "Bệnh nhân",
        you: "Bạn",
      },
      statusLabels: {
        sending: "Đang gửi",
        read: "Đã đọc",
        sent: "Đã gửi",
        delivered: "Đã chuyển đến",
      },
      statusAriaTemplate: "Tin nhắn {status}",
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
            "Chào bạn, tôi nhận thấy vấn đề này cần theo dõi thêm. Bạn có thể cung cấp thêm chi tiết được không?",
        },
        documentsReviewed: {
          label: "Đã xem tài liệu",
          content:
            "Tôi đã xem tài liệu của bạn và mọi thứ ổn. Hãy cho tôi biết nếu có câu hỏi.",
        },
        appointmentReminder: {
          label: "Nhắc nhở lịch hẹn",
          content:
            "Đây là lời nhắc về lịch hẹn sắp tới của bạn. Vui lòng xác nhận xem bạn có thể tham gia được không.",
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
    guidelines: {
      viewOnlyTitle: "Quyền truy cập chỉ xem",
      viewOnlyDescription:
        "Bạn có quyền truy cập chỉ đọc vào các bản diễn giải hướng dẫn của bệnh nhân này. Bạn không thể kích hoạt phân tích mới hoặc chọn các bản diễn giải hướng dẫn.",
      cardTitle: "Phân tích diễn giải hướng dẫn NCCN",
      cardDescription:
        "Xem phân tích diễn giải hướng dẫn của bệnh nhân dựa trên các hướng dẫn thực hành lâm sàng NCCN.",
      languageToggle: {
        legend: "Ngôn ngữ hiển thị",
        modes: {
          patient: "Ngôn ngữ bệnh nhân",
          my: "Ngôn ngữ của tôi",
        },
        translating: "Đang dịch…",
        automatedNotice:
          "Bản dịch tự động — chưa được xác minh. Hãy đối chiếu với báo cáo gốc bằng ngôn ngữ của bệnh nhân trước khi đưa ra quyết định.",
        errors: {
          translationFailed: "Không thể dịch báo cáo. Vui lòng thử lại.",
        },
      },
      noReport: "Không có dữ liệu báo cáo tổng hợp.",
      generatedTemplate: "Đã tạo {time}",
      unknownTime: "không rõ",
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
        analysisStarted: "Đã bắt đầu phân tích diễn giải hướng dẫn.",
      },
      emptyState: {
        noGuidelineSelected: "Chưa chọn bản diễn giải hướng dẫn nào.",
        selectGuidelineButton: "Chọn bản diễn giải hướng dẫn",
        noAnalysisYet: "Chưa có phân tích nào cho bản diễn giải hướng dẫn này.",
        runAnalysisButton: "Chạy phân tích",
      },
      selectorDialog: {
        title: "Chọn bản diễn giải hướng dẫn",
        description: "Chọn một bản diễn giải hướng dẫn để chạy phân tích.",
      },
    },
    timeline: {
      cardTitle: "Dòng thời gian sức khỏe bệnh nhân",
      cardDescription: "Xem các sự kiện sức khỏe và cột mốc theo thời gian.",
      viewOnly: {
        title: "Quyền truy cập chỉ xem",
        description:
          "Bạn có quyền truy cập chỉ đọc vào dòng thời gian của bệnh nhân này. Bạn không thể thêm hoặc chỉnh sửa các sự kiện trên dòng thời gian.",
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
          title: "Cập nhật chỉ số sinh học",
          description: "Các chỉ dấu viêm cho thấy cải thiện",
        },
        medicalDocumentUpload: {
          title: "Tải lên tài liệu y tế",
          description: "Đã tải lên báo cáo giới thiệu của bác sĩ chuyên khoa",
        },
        medicationInteractionAlert: {
          title: "Cảnh báo: Tương tác thuốc",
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
      viewOnlyTitle: "Quyền truy cập chỉ xem",
      viewOnlyDescription:
        "Bạn chỉ có quyền xem các chỉ số sinh học của bệnh nhân này. Bạn không thể thêm kết quả mới.",
      empty: "Không có dữ liệu chỉ số sinh học cho bệnh nhân này.",
      recentReadings: "Kết quả gần đây",
      trends: "Xu hướng",
      trendsPanel: {
        empty: "Chưa có dữ liệu xu hướng chỉ số sinh học.",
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
          biomarker: "Chỉ số sinh học",
          value: "Giá trị",
          referenceRange: "Khoảng tham chiếu",
          date: "Ngày",
          status: "Trạng thái",
        },
        status: {
          outOfRange: "Ngoài ngưỡng",
          normal: "Bình thường",
          notAssessed: "Chưa đánh giá",
          qualitative: "Định tính",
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
          symptomPlaceholder: "Ví dụ: Đau đầu nhẹ",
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
        title: "Quyền truy cập chỉ xem",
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
        title: "Giám sát đóng góp nghiên cứu",
        descriptionTemplate:
          "Xem xét lời mời chiến dịch, trạng thái đồng ý và lịch sử xuất cho {name}.",
        stats: {
          eligibleCampaigns: "Chiến dịch đủ điều kiện",
          eligibleHint: "Dựa trên bộ lọc nhóm",
          activeConsents: "Sự đồng ý đang có hiệu lực",
          activeHint: "Đã loại trừ các sự đồng ý đang chờ hoặc đã thu hồi",
          exportsRecorded: "Số bản xuất đã ghi nhận",
          exportsHint:
            "Bao gồm các bản xuất đang chờ trong hàng đợi và đã hoàn tất",
        },
      },
      matches: {
        title: "Khớp nhóm",
        description:
          "Tự động hóa Polaris làm mới các kết quả khớp hàng đêm. Sử dụng danh sách này để định hướng trao đổi với người chăm sóc trước khi bắt đầu xuất.",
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
          "Bật/tắt sự đồng ý từ trang chủ bệnh nhân. Bộ phận hỗ trợ có thể kích hoạt làm mới bản xuất bên dưới khi trạng thái đồng ý đang có hiệu lực.",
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
          "Theo dõi các bản xuất ẩn danh và trạng thái thanh toán cho từng chiến dịch.",
        empty: "Chưa có bản xuất nào được tạo.",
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
          paid: "Đã thanh toán",
          failed: "Thất bại",
        },
        copyReference: "Sao chép tham chiếu thanh toán",
        copied: "Đã sao chép",
        download: "Tải xuống",
        expiresLabel: "Hết hạn {datetime}",
        linkExpired: "Liên kết hết hạn",
      },
      actions: {
        export: "Tạo bản xuất",
        exporting: "Đang xuất…",
      },
      toasts: {
        exportCreated: "Đã tạo bản xuất",
        exportQueued:
          "Tác vụ xuất đã được đưa vào hàng đợi. Theo dõi bên dưới để biết tiến độ hoàn tất.",
        exportQueuedWithCount:
          "Đã đưa {count} bản ghi vào hàng đợi để gửi. Theo dõi bên dưới để biết tiến độ hoàn tất.",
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
      mobileSummary: {
        text: "Thư viện hồ sơ y tế bảo mật của bạn. AI tự động trích xuất dữ liệu quan trọng và tóm tắt mỗi tài liệu tải lên.",
        nextStep: "Xem bản tóm tắt mới nhất",
      },
      header: {
        uploadedTemplate: "Đã tải lên {relative} · {type}",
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
        reviewedByTeam: "người chăm sóc",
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
        supportAuthor: "Người chăm sóc",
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
    },
    secondOpinion: {
      viewOnly: {
        title: "Quyền truy cập chỉ xem",
        description:
          "Bạn chỉ có quyền xem ý kiến thứ hai của bệnh nhân này. Bạn không thể tạo báo cáo mới.",
      },
      cardTitle: "Ý kiến thứ hai AI",
      cardDescription:
        "Xem báo cáo ý kiến thứ hai do AI cung cấp dựa trên các phân tích diễn giải hướng dẫn của bệnh nhân.",
      languageToggle: {
        legend: "Ngôn ngữ hiển thị",
        modes: {
          patient: "Ngôn ngữ bệnh nhân",
          my: "Ngôn ngữ của tôi",
        },
        translating: "Đang dịch…",
        automatedNotice:
          "Bản dịch tự động — chưa được xác minh. Hãy đối chiếu với báo cáo gốc bằng ngôn ngữ của bệnh nhân trước khi đưa ra quyết định.",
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
        missing_guideline: "Cần có phân tích diễn giải hướng dẫn.",
        missing_analysis_context: "Thiếu ngữ cảnh phân tích.",
      },
      messages: {
        noAnalyses:
          "Không tìm thấy phân tích diễn giải hướng dẫn nào. Vui lòng chạy phân tích diễn giải hướng dẫn trước khi yêu cầu ý kiến thứ hai.",
        manageRequired:
          "Bạn cần quyền quản lý để tạo báo cáo ý kiến thứ hai mới.",
      },
      form: {
        analysisLabel: "Chọn phân tích diễn giải hướng dẫn",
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
              "Chỉ người chăm sóc mới có thể yêu cầu quyền quản lý.",
            "relationship-not-found": "Không tìm thấy mối quan hệ hỗ trợ.",
            "caregiver-not-active":
              "Chỉ người chăm sóc đang hoạt động mới có thể yêu cầu quyền quản lý.",
            "already-has-manage-access": "Bạn đã có quyền quản lý.",
            "request-failed": "Không thể gửi yêu cầu.",
            "unsupported-action": "Hành động không được hỗ trợ.",
          },
        },
      },
      caregivers: {
        title: "Quyền truy cập của người chăm sóc",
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
        resourceIdLabel: "ID tài nguyên: {id}",
        actions: {
          showMore: "Xem thêm",
          showLess: "Thu gọn",
        },
        roles: {
          admin: "Quản trị viên",
          patient: "Bệnh nhân",
          supportTeam: "Người chăm sóc",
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
          credits: "Tín dụng",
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
        delayed: "Bị chậm—đang tự động thử lại…",
        failed: "Không thể tạo tóm tắt lâm sàng.",
        queueFailed: "Không thể đưa tác vụ tóm tắt lâm sàng vào hàng đợi.",
        regenerateFailed: "Không thể tạo lại tóm tắt lâm sàng.",
        empty: "Tóm tắt lâm sàng chưa khả dụng.",
        noSnapshot: "Không có ngữ cảnh bản chụp hồ sơ bệnh nhân.",
      },
      insights: {
        guideline: {
          title: "Nhận định từ hướng dẫn",
          empty:
            "Chưa có phân tích hướng dẫn điều trị nào được tạo cho bệnh nhân này.",
          cta: "Xem phân tích hướng dẫn điều trị",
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
        unreadTemplate: "{count} tin nhắn{suffix} chưa đọc đang chờ phản hồi.",
        unreadSuffixPlural: "",
        caughtUp: "Đã cập nhật hết—không có tin nhắn chưa đọc.",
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
      viewOnlyTitle: "Quyền chỉ xem",
      viewOnlyDescription:
        "Bạn chỉ có quyền xem các thử nghiệm lâm sàng của bệnh nhân này. Bạn không thể chạy ghép cặp mới.",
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
            body: "Các giải thích bằng ngôn ngữ dễ hiểu cùng bối cảnh lâm sàng biến giấy ra viện, báo cáo giải phẫu bệnh và phiếu xét nghiệm thành những bước tiếp theo bạn có thể thực hiện.",
          },
          {
            title: "Cùng nhau chủ động",
            body: "Xem nhanh lịch hẹn, công việc và thay đổi chỉ dấu sinh học—sau đó chia sẻ bản tóm tắt với những người đang hỗ trợ bạn.",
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
                "Dòng thời gian, xu hướng chỉ dấu sinh học và tài liệu được đồng bộ cho bạn và đội ngũ chăm sóc.",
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
                "Bạn quyết định ai thấy gì—sự đồng ý được phân quyền chi tiết, có thể thu hồi và được ghi lại.",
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
          {
            label: "Số phút tiết kiệm trước buổi hẹn",
            value: "36",
          },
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
          "Tiến trình hồi phục không phải là một đường thẳng. Polaris giúp mọi thứ ngăn nắp để bạn có thể tập trung nghỉ ngơi khi cần.",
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
    title: "Trang chủ",
    uploadDocument: "Tải lên hồ sơ",
    reviewTimeline: "Xem dòng thời gian",
    inviteSupportTeam: "Mời ai đó",
    getSecondOpinion: "Ý kiến thứ hai",
    greeting: "Xin chào, {preferredName}!",
    greetingFallback: "Chào bạn!",
    header: {
      assistant: {
        ready: "Trợ lý AI sẵn sàng",
        inactive: "Trợ lý AI chưa hoạt động",
        lastSessionTemplate: "Phiên gần nhất {timestamp}",
        promptsTemplate: "Câu hỏi {count}",
        promptsThisWeekLabel: "Câu hỏi tuần này",
        repliesTemplate: "Trả lời {count}",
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
        todos: "Việc cần làm",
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
      hisExport: "Dữ liệu lâm sàng cho EMR",
      hisExportDescription:
        "Tạo bản dự thảo lâm sàng liên kết nguồn để bác sĩ có chứng chỉ hành nghề xem xét trước khi sử dụng trong HIS/EMR.",
      hisExportRequiresGuideline:
        "Hãy chạy phân tích hướng dẫn trước để bật tính năng này.",
      hisExportUnavailable:
        "Chưa khả dụng cho đến khi có quy trình kiểm soát xác minh nguồn và bác sĩ có chứng chỉ hành nghề xem xét.",
      hisExportGuidelineDate: "Dựa trên phân tích hướng dẫn từ {date}",
      patientEducation: "Báo cáo Giáo dục Bệnh nhân",
      patientEducationDescription:
        "Tạo báo cáo ngôn ngữ dễ hiểu để bệnh nhân mang về nhà.",
      proFeatureCost: "{credits} tín dụng",
      hisExportFields: {
        diagnosis: "Chẩn đoán",
        staging: "Giai đoạn",
        treatmentPlan: "Kế hoạch điều trị",
        medications: "Thuốc",
        biomarkers: "Chỉ dấu sinh học",
        narrative: "Tường thuật",
      },
      copyToClipboard: "Sao chép vào bảng tạm",
      copiedToClipboard: "Đã sao chép!",
      downloadPdf: "Tải PDF",
      openTool: "Mở",
      runAll: {
        title: "Chạy tất cả phân tích",
        description:
          "Bắt đầu hướng dẫn, ý kiến thứ hai, thử nghiệm lâm sàng và phân tích phân tử cùng lúc.",
        button: "Chạy tất cả",
        running: "Đang bắt đầu...",
        earlierSnapshot:
          "Các kết quả này sử dụng bản chụp hồ sơ bệnh nhân trước đó. Hãy bắt đầu phân tích mới để bao gồm các hồ sơ mới hơn.",
        noGuidelineNotice:
          "Không tìm thấy hướng dẫn được hỗ trợ cho bản chụp hồ sơ bệnh nhân này.",
        statuses: {
          notApplicable: "Không áp dụng",
          guidelineUnavailable: "Không khả dụng — cần có hướng dẫn được hỗ trợ",
        },
        secondOpinionErrors: {
          incomplete:
            "Báo cáo kết thúc trước khi hoàn tất và không được công bố.",
          missingSections:
            "Báo cáo thiếu các phần bắt buộc và không được công bố.",
          diagnosticReview:
            "Không thể xác thực an toàn phần đánh giá chẩn đoán.",
          treatmentReview: "Không thể xác thực an toàn phần đánh giá điều trị.",
          actionSections: "Không thể xác thực an toàn các phần hành động.",
          invalid: "Không thể xác thực an toàn báo cáo.",
          retry: "Thử lại",
        },
        conditionTieDescription:
          "Hồ sơ có nhiều chẩn đoán chính có thể phù hợp. Hãy chọn chẩn đoán đã được nhóm chăm sóc xác nhận trước khi chạy phân tích.",
        verificationReminder: {
          title: "Kiểm tra thông tin đã trích xuất",
          description:
            "Thông tin do AI trích xuất có thể thiếu hoặc không chính xác. Hãy đối chiếu với hồ sơ gốc trước khi sử dụng các phân tích này.",
        },
        toasts: {
          started: "Các phân tích đang được thực hiện.",
          partialFailureTemplate:
            "Đã bắt đầu với một số lỗi. Không thể bắt đầu: {tools}.",
          allFailedTemplate:
            "Không thể bắt đầu phân tích. Không thể bắt đầu: {tools}.",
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
          showLess: "Thu gọn",
        },
        roles: {
          admin: "Quản trị viên",
          patient: "Bệnh nhân",
          supportTeam: "Người chăm sóc",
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
          credits: "Tín dụng",
        },
      },
      relativeFallback: "gần đây",
    },
    overview: {
      title: "Trang chủ",
      breadcrumb: "Trang chủ",
      welcomeBack: "Chào mừng bạn trở lại",
      healthSummary: "Tổng quan tình trạng sức khỏe của bạn.",
      mobileSummary: {
        withFlaggedBiomarkers:
          "Kết quả xét nghiệm của bạn cần chú ý: {count} chỉ số bị cảnh báo.",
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
          reviewProcessed: "Chờ và xem nội dung hồ sơ đã xử lý",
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
      biomarkersTracked: "Chỉ dấu sinh học được theo dõi",
      selfReportsThisWeek: "Báo cáo tuần này",
      latestDocuments: "Tài liệu mới nhất",
      latestDocumentsDescription:
        "Các tài liệu bạn vừa thêm và trạng thái xử lý.",
      buildYourHealthRecord: "Xây dựng hồ sơ sức khỏe",
      buildYourHealthRecordDescription:
        "Bắt đầu bằng cách tải lên hồ sơ y tế đầu tiên. Polaris sẽ tự động sắp xếp và tạo tóm tắt cũng như dòng thời gian cho bạn.",
      uploadDocumentAction: "Tải lên hồ sơ",
      autoExtractTip:
        "Polaris tự động trích xuất chẩn đoán, thuốc và chỉ dấu sinh học để hiển thị trên toàn bộ trung tâm chỉ trong vài giây.",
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
        "Tạo một sự kiện trên dòng thời gian để tạo bản tóm tắt có thể in cho buổi khám tiếp theo của bạn.",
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
        "Hồ sơ bạn thêm bây giờ sẽ tự động điền kết quả xét nghiệm vào đây. Hãy tự ghi chỉ số nếu bạn muốn lưu lại thông tin chưa có trong bệnh án.",
      logBiomarker: "Ghi kết quả xét nghiệm",
      baselineLabsTip:
        "Nhập kết quả xét nghiệm trong 90 ngày qua — Polaris sẽ giúp bạn phát hiện ngay các giá trị bất thường.",
      observed: "Kết quả",
      range: "Phạm vi tham chiếu",
      selfReportedNotes: "Ghi chú triệu chứng",
      selfReportedNotesDescription:
        "Các triệu chứng và ghi chú bạn đã nhập gần đây.",
      entryLogged: "mục đã ghi",
      entriesLogged: "mục đã ghi",
      categoryTracked: "danh mục",
      categoriesTracked: "danh mục",
      highSeverityNote: "ghi chú mức độ nghiêm trọng cao",
      highSeverityNotes: "ghi chú mức độ nghiêm trọng cao",
      captureHowYouFeel: "Bạn cảm thấy thế nào?",
      captureHowYouFeelDescription:
        "Ghi chú hàng ngày giúp đội ngũ chăm sóc nắm bắt tình hình. Bắt đầu với triệu chứng, tâm trạng hoặc phản ứng thuốc.",
      addSelfReport: "Thêm ghi chú",
      sharingPatternTip:
        "Bạn muốn chia sẻ một quy luật với người chăm sóc? Hãy gắn thẻ ghi chú để họ nhận được cập nhật trong bản tóm tắt của mình.",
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
              "Kéo thả hình ảnh, ghi chú và báo cáo xét nghiệm. Polaris sắp xếp từng trang và tự động trích xuất chỉ dấu sinh học, thuốc và ngữ cảnh lần khám.",
            badge: "Tài liệu",
          },
          seeTimeline: {
            title: "Xem dòng thời gian",
            description:
              "Mỗi tài liệu sẽ đưa vào dòng thời gian Polaris, làm nổi bật các mốc quan trọng và chỉ dấu sinh học để bạn theo dõi xu hướng mà không cần bảng tính.",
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
                "Đóng gói hồ sơ Polaris thành bản tóm tắt sẵn sàng cho bác sĩ, làm nổi bật chỉ dấu sinh học chính, câu hỏi và bước theo dõi gợi ý.",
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
                "Quét tức thì các thử nghiệm y học chính xác khớp với chỉ dấu sinh học, chẩn đoán, vị trí và phác đồ điều trị của bạn.",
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
        "Đây là không gian dành cho bạn để quản lý lời mời, xem các cập nhật và trao đổi một cách an toàn.",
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
        title: "Liên kết tải lên cho bệnh nhân",
        description:
          "Chia sẻ liên kết dùng một lần để bệnh nhân này có thể tải lên hồ sơ mà không cần đăng nhập. Liên kết sẽ hết hạn trong vòng 24 giờ.",
        createButton: "Tạo liên kết tải lên",
        creating: "Đang tạo…",
        activeBadge: "Đang hoạt động",
        revokedBadge: "Không khả dụng",
        copyButton: "Sao chép liên kết",
        revokeButton: "Thu hồi liên kết",
        revoking: "Đang thu hồi…",
        empty: "Chưa có liên kết tải lên nào được tạo cho bệnh nhân này.",
        activeDescription:
          "Bất kỳ ai có URL này đều có thể thực hiện một lần tải lên cho bệnh nhân được quản lý này trước khi liên kết hết hạn.",
        revokedDescription:
          "Liên kết này đã hết hạn, đã được sử dụng hoặc đã bị thu hồi. Hãy tạo một liên kết mới khi cần tải lên lại.",
        agreementAcceptedTemplate: "Đã chấp nhận thỏa thuận vào {date}",
        lastUsedTemplate: "Sử dụng lần cuối vào {date}",
        neverUsed: "Chưa được sử dụng",
        toasts: {
          created: "Liên kết tải lên đã sẵn sàng.",
          revoked: "Đã thu hồi liên kết tải lên.",
          copied: "Đã sao chép liên kết tải lên.",
          copyFailed:
            "Không thể sao chép liên kết. Vui lòng chọn và sao chép thủ công.",
          failed: "Thao tác với liên kết tải lên không thành công.",
        },
      },
      professionalTools: {
        title: "Công cụ chuyên nghiệp",
        badge: "Chuyên nghiệp",
        description:
          "Khởi chạy các báo cáo dành cho bác sĩ lâm sàng cho bệnh nhân ủy quyền ngay từ bảng điều khiển của bạn.",
        hisExportTitle: "Trình tạo dữ liệu lâm sàng HIS/EMR",
        hisExportDescription:
          "Tạo dữ liệu lâm sàng có cấu trúc và ghi chú tường thuật phù hợp với hệ thống y tế.",
        patientEducationTitle: "Báo cáo giáo dục bệnh nhân",
        patientEducationDescription:
          "Tạo tài liệu hướng dẫn bằng ngôn ngữ đơn giản để bệnh nhân và gia đình mang về.",
        launchTitle: "Khởi chạy cho bệnh nhân ủy quyền",
        launchLabel: "Mở phần Khám phá của {name}",
        patientNameFallback: "bệnh nhân ủy quyền",
        noProxyPatients:
          "Tạo bệnh nhân ủy quyền để mở khóa các công cụ này trong không gian làm việc dành riêng cho bệnh nhân.",
      },
      activePatients: "Bệnh nhân đang hoạt động",
      secureAccess: "Bạn có quyền truy cập an toàn",
      pendingInvitations: "Lời mời đang chờ xử lý",
      waitingResponse: "Đang chờ phản hồi của bạn",
      unreadThreads: "Luồng tin nhắn chưa đọc",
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
          "Chưa có bệnh nhân ủy quyền nào. Hãy tạo một tài khoản để quản lý hồ sơ thay mặt họ.",
        managingBanner: "Đang quản lý thay mặt cho {patientName}",
        scopeDescription:
          "Có thể dùng hồ sơ, nhiệm vụ và quy trình đã phê duyệt. Không thể dùng nhắn tin và chấp thuận nghiên cứu.",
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
      apiErrors: {
        paymentNotConfigured: "Chưa cấu hình xử lý thanh toán",
        invalidJsonBody: "Nội dung JSON không hợp lệ",
        invalidCreditsTemplate:
          "Số tín dụng phải là số nguyên lớn hơn hoặc bằng {minCredits}",
        checkoutFailed: "Không thể tạo phiên thanh toán",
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
          singular: "Còn 1 tín dụng dùng thử miễn phí",
          pluralTemplate: "Còn {count} tín dụng dùng thử miễn phí",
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
        creditDeductedToastTitle: "Đã sử dụng tín dụng",
        creditDeductedToastMessage: {
          singular: "Đã trừ 1 tín dụng",
          pluralTemplate: "Đã trừ {count} tín dụng",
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
          "{creditsPerAnalysis} tín dụng = 1 phân tích. ${pricePerCredit} mỗi tín dụng (${pricePerAnalysis} mỗi phân tích).",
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
          defaultTemplate: "Mua {credits} tín dụng với ${price}",
          processing: "Đang xử lý…",
        },
        stripeNote: "Thanh toán an toàn qua Stripe",
      },
      pricing: {
        title: "Bảng giá",
        description: "Giá đơn giản, minh bạch cho dịch vụ AI",
        perCredit: "Theo tín dụng",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} tín dụng = 1 phân tích (${pricePerAnalysis} mỗi phân tích)",
        bullets: {
          cached: "Xem kết quả đã lưu luôn miễn phí",
          refund: "Hoàn tiền đầy đủ nếu phân tích thất bại",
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
          reservation: "Tạm giữ",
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
    },
    documents: {
      title: "Kho tài liệu",
      breadcrumb: "Tài liệu",
      pageTitle: "Kho tài liệu cá nhân",
      pageDescription:
        "Tải lên và sắp xếp hồ sơ sức khỏe của bạn. Polaris sẽ tóm tắt và làm nổi bật các chi tiết chính khi tài liệu được xử lý.",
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
          fallbackName: "Báo cáo đã khôi phục",
          pageCountError: "Báo cáo nhiều trang phải bao gồm từ 2 đến 15 trang.",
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
          "Tài liệu này vẫn đang được xử lý. Bản tóm tắt AI sẽ xuất hiện tại đây khi sẵn sàng.",
        tokensProcessed: "{count} token đã được xử lý",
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
          summary: "Tóm tắt",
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
        saveChanges: "Lưu thay đổi",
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
        requeuing: "Đang đưa lại vào hàng đợi…",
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
        notProcessed: "Tài liệu này chưa được trợ lý AI xử lý.",
        tokensProcessedLabel: "Token đã xử lý: {count}",
        processingHistory: "Lịch sử xử lý",
        queueAttempts:
          "Số lần thử trong hàng đợi, số lần thử lại và thông tin lỗi.",
        noJobs: "Chưa có công việc nào được ghi lại cho tài liệu này.",
        queued: "Trong hàng đợi",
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
        exportAudit: "Xuất nhật ký kiểm toán (CSV)",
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
          documentDateAwaitingExtraction: "Chờ trích xuất",
          documentDateTooltip: "Nhấp để chỉnh sửa ngày tài liệu",
          documentDateUpdated: "Đã cập nhật ngày tài liệu.",
          queueStatus: "Trạng thái hàng chờ",
          summary: "Tóm tắt",
          viewSummaryAriaTemplate: "Xem tóm tắt cho {title}",
          aiStatus: "Trạng thái AI",
          queueStatusNoJobs: "Không có tác vụ nào đang chờ",
          queueStatusWaitingTemplate: "Đang chờ phân tích từ {time}",
          queueStatusNotAvailable: "không có",
          summaryAwaiting: "Đang chờ thông tin chi tiết từ AI",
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
        invalidRequestBody: "Nội dung yêu cầu không hợp lệ",
        missingMessages: "Thiếu tin nhắn",
        missingSessionId: "Thiếu ID phiên",
        sessionNotFoundOrArchived: "Không tìm thấy phiên hoặc đã được lưu trữ",
        emptyPrompt: "Câu hỏi trống",
        failedToProcessRequest: "Không thể xử lý yêu cầu trò chuyện",
      },
      breadcrumb: "Trợ lý",
      heroTitle: "Không gian làm việc Trợ lý AI",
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
      reliability: {
        inputLabel: "Nhắn tin cho trợ lý sức khỏe AI",
        retry: "Thử lại",
        stop: "Dừng",
        incompleteResponse:
          "Phản hồi bị gián đoạn và có thể chưa đầy đủ. Hãy xem xét kỹ hoặc thử lại.",
        safetyNotice:
          "Polaris là trợ lý AI, không phải bác sĩ, và cuộc trò chuyện này không được giám sát. Không dùng cho trường hợp khẩn cấp. Nếu có thể là tình huống khẩn cấp, hãy liên hệ dịch vụ cấp cứu địa phương ngay.",
      },
      toasts: {
        sendFailed: "Không thể gửi tin nhắn. Vui lòng thử lại.",
        selectConversation:
          "Vui lòng chọn một cuộc hội thoại trước khi gửi tin nhắn.",
        waitStreaming: "Vui lòng đợi phản hồi hiện tại hoàn tất.",
      },
      stats: {
        online: "Trực tuyến & Sẵn sàng",
        idle: "Đang chờ",
        prompts: "Câu hỏi",
        responses: "Phản hồi",
        thisWeek: "tuần này",
        flagged: "Đã đánh dấu",
        biomarkers: "chỉ số sinh học",
        latestDoc: "Tài liệu mới nhất:",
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
        messageActions: "Thao tác tin nhắn",
        copy: "Sao chép văn bản",
        delete: "Xóa tin nhắn",
        deleteConfirm: "Bạn có chắc chắn muốn xóa tin nhắn này không?",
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
        title: "Chưa có cuộc trò chuyện nào",
        descriptionPatient:
          "Hãy mời người thân hoặc bạn bè tham gia vòng tròn chăm sóc để bắt đầu trò chuyện.",
        descriptionCaregiver:
          "Khi bệnh nhân mời bạn tham gia nhóm người chăm sóc, cuộc trò chuyện sẽ xuất hiện tại đây.",
      },
      selectThread: {
        title: "Chọn cuộc hội thoại",
        description: "Chọn một cuộc hội thoại từ danh sách để xem tin nhắn.",
      },
      threadItem: {
        noMessages: "Chưa có tin nhắn",
      },
      threadEmptyState: {
        title: "Bắt đầu cuộc trò chuyện",
        description: "Gửi tin nhắn đầu tiên để bắt đầu.",
      },
      statusLabels: {
        sending: "Đang gửi",
        sent: "Đã gửi",
        delivered: "Đã chuyển",
        read: "Đã đọc",
      },
      statusAriaTemplate: "Tin nhắn {status}",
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
        updateError: "Không thể cập nhật quyền của người chăm sóc.",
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
        acceptRoleRequired: "Chỉ người chăm sóc mới có thể chấp nhận lời mời.",
        relationshipIdRequired: "Cần có ID mối quan hệ.",
        acceptFailed: "Không thể chấp nhận lời mời.",
        revokeFailed: "Không thể thu hồi quyền truy cập.",
      },
      pageTitle: "Nhóm người chăm sóc của tôi",
      pageDescriptionTemplate:
        "{name}, hãy mời người thân hoặc bạn bè giúp bạn sắp xếp và quản lý cuộc sống. Bạn kiểm soát những gì họ có thể xem và có thể thu hồi quyền truy cập bất cứ lúc nào.",
      invite: {
        title: "Mời người đồng hành",
        description:
          "Gửi email mời họ tham gia. Họ sẽ cần tạo tài khoản hoặc đăng nhập để chấp nhận lời mời.",
        form: {
          emailLabel: "Email",
          emailPlaceholder: "support@example.com",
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
          "Mời ai đó hỗ trợ bạn bằng cách chia sẻ dữ liệu sức khỏe của bạn một cách an toàn.",
      },
      active: {
        title: "Người chăm sóc đang hoạt động ({count})",
        description:
          "Những người chăm sóc này đã chấp nhận và có thể truy cập dữ liệu của bạn.",
      },
      pending: {
        title: "Lời mời đang chờ ({count})",
        description: "Đang chờ người chăm sóc chấp nhận lời mời.",
      },
      revoked: {
        title: "Đã thu hồi quyền truy cập ({count})",
        description: "Những người chăm sóc này không còn quyền truy cập.",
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
        caregiverNameFallback: "Người chăm sóc",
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
          canEditTitle: "Có thể chỉnh sửa dữ liệu",
          canEditDescription:
            "Thành viên này có thể thêm hoặc sửa đổi dữ liệu của bạn.",
          viewOnlyTitle: "Quyền chỉ xem",
          viewOnlyDescription:
            "Thành viên này có thể xem các cập nhật nhưng không thể chỉnh sửa.",
          editToggleLabel: "Quyền chỉnh sửa",
          editToggleAriaEnable: "Bật quyền chỉnh sửa cho {name}",
          editToggleAriaDisable: "Tắt quyền chỉnh sửa cho {name}",
        },
        meta: {
          invited: "Đã mời {time}",
          accepted: "Đã chấp nhận {time}",
          revoked: "Đã thu hồi {time}",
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
          descriptionTemplate: "Cấp độ truy cập: {level}",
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
        revokeButton: "Thu hồi quyền truy cập",
        sendingInvitation: "Đang gửi lời mời…",
        pending: "đang chờ",
        status: {
          pending: "Đang chờ",
          accepted: "Đã chấp nhận",
          revoked: "Đã thu hồi",
        },
      },
      toasts: {
        inviteSent: "Đã gửi lời mời thành công",
        accessRevoked: "Đã thu hồi quyền truy cập",
        permissionsUpdated: "Đã cập nhật quyền của người chăm sóc",
      },
    },
    patients: {
      breadcrumb: "Bệnh nhân của tôi",
      pageTitle: "Bệnh nhân của tôi",
      pageDescriptionTemplate:
        "{name}, bạn có quyền truy cập an toàn vào dữ liệu sức khỏe của những bệnh nhân đã mời bạn. Bạn có thể xem hồ sơ sức khỏe của họ và giao tiếp qua tin nhắn bảo mật.",
      empty: {
        title: "Chưa có bệnh nhân nào",
        description:
          "Hãy chờ bệnh nhân mời bạn vào nhóm người chăm sóc của họ. Khi bạn chấp nhận lời mời, bạn sẽ thấy họ ở đây.",
      },
      active: {
        title: "Bệnh nhân đang hoạt động ({count})",
        description:
          "Bạn có quyền truy cập vào dữ liệu sức khỏe và tin nhắn của những bệnh nhân này.",
      },
      pending: {
        title: "Lời mời đang chờ ({count})",
        description:
          "Những bệnh nhân này đã mời bạn nhưng bạn chưa chấp nhận lời mời.",
      },
      card: {
        relationshipPrefix: "Mối quan hệ: {relationship}",
        status: {
          pending: "Đang chờ",
          accepted: "Đã chấp nhận",
          revoked: "Đã thu hồi",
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
      pageTitle: "Dòng thời gian sức khỏe của bạn",
      mobileSummary: {
        text: "Dòng thời gian có cấu trúc về hành trình sức khỏe của bạn, được tự động cập nhật từ hồ sơ.",
        nextStep: "Xem sự kiện gần đây",
      },
      pageDescription:
        "Mỗi tài liệu được xử lý sẽ tự động trở thành một cột mốc có ghi ngày. Bạn có thể lọc, xuất dữ liệu hoặc tự thêm sự kiện bất cứ khi nào cần thêm chi tiết.",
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
        biomarker: "Dấu ấn sinh học",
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
        label: "Lọc sự kiện dòng thời gian",
        placeholder: "Lọc theo loại sự kiện",
        allEvents: "Tất cả sự kiện",
      },
      views: {
        enhanced: "Chế độ nâng cao",
        classic: "Chế độ cổ điển",
      },
      showingCount: "Đang hiển thị {filtered} trên tổng số {total} sự kiện.",
      actions: {
        print: "In dòng thời gian",
        exportCsv: "Xuất CSV",
      },
      dateUnknown: "Không rõ ngày",
      uploadedDateDetailTemplate: "Đã tải lên {date}",
      empty:
        "Không có sự kiện nào khớp với bộ lọc này. Polaris sẽ tiếp tục thêm các mục ngay khi tài liệu mới được xử lý xong.",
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
          title: "Cập nhật dấu ấn sinh học",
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
        countTemplate: "Tìm thấy {count} báo cáo{s}",
        fallbackTitle: "Tự báo cáo",
        severityLabel: "Mức độ {value}",
      },
      breadcrumb: "Ghi chú triệu chứng",
      pageTitle: "Ghi chú triệu chứng",
      pageDescription:
        "Triệu chứng hàng ngày, cập nhật tình trạng sức khỏe và ghi chú do bệnh nhân nhập.",
      safetyNotice:
        "Polaris hoặc nhóm chăm sóc không theo dõi liên tục các ghi chú này. Không dùng cho trường hợp khẩn cấp. Nếu triệu chứng có thể khẩn cấp, hãy liên hệ dịch vụ cấp cứu địa phương hoặc nhóm ung bướu trực ngay.",
      assistantSummary: {
        empty:
          "Chưa có báo cáo tự ghi nào. Hãy chia sẻ một ghi chú ngắn để trợ lý có thể nhận diện các quy luật cho nhóm chăm sóc của bạn.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " về {symptom}",
        dateLabelTemplate: " ghi nhận {date}",
        summaryOneTemplate:
          "Gần nhất: {category}{severityLabel}{symptomLabel}{dateLabel}. Tổng cộng 1 ghi chú.",
        summaryManyTemplate:
          "Gần nhất: {category}{severityLabel}{symptomLabel}{dateLabel}. Tổng cộng {count} ghi chú.",
      },
      filter: {
        label: "Lọc báo cáo tự ghi",
        placeholder: "Lọc theo danh mục",
        all: "Tất cả danh mục",
      },
      empty:
        "Không có báo cáo tự ghi nào phù hợp với bộ lọc này. Hãy thêm một ghi chú mới để trợ lý luôn được cập nhật.",
      list: {
        symptom: "Triệu chứng: {value}",
        severity: "Mức độ: {value}",
      },
      dialog: {
        trigger: "Thêm ghi chú",
        title: "Thêm báo cáo tự ghi",
        description:
          "Lưu ghi chú sức khỏe riêng tư vào hồ sơ của bạn. Ghi chú này không được Polaris hoặc nhóm chăm sóc của bạn theo dõi liên tục.",
        urgent: {
          title: "Nhận trợ giúp khẩn cấp ngay",
          acknowledge: "Tôi hiểu",
        },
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
          severityLabel: "Mức độ nghiêm trọng",
          severityPlaceholder: "Chọn mức độ",
          severityOptions: {
            none: "Không có",
            mild: "Nhẹ",
            moderate: "Trung bình",
            severe: "Nặng",
            critical: "Nghiêm trọng",
          },
          notesLabel: "Ghi chú",
          notesPlaceholder:
            "Chia sẻ những gì bạn nhận thấy, cảm giác của bạn hoặc bất kỳ điều gì cần lưu ý.",
          saveButton: "Lưu ghi chú",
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
          apiErrors: {
            patientOnlyDraft:
              "Chỉ bệnh nhân mới có thể soạn thảo báo cáo tự ghi.",
            patientOnlyVoice:
              "Chỉ bệnh nhân mới có thể sử dụng tính năng đọc chính tả bằng giọng nói.",
            methodNotAllowed: "Phương thức không được phép.",
            transcriptRequired: "Bắt buộc phải có bản ghi lời thoại.",
            draftUnavailable: "Bản nháp bằng giọng nói chưa được cấu hình.",
            voiceUnavailable: "Đọc chính tả bằng giọng nói chưa được cấu hình.",
            tokenUnavailable:
              "Mã token đọc chính tả bằng giọng nói chưa được cấp phát.",
          },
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
        saved: "Đã ghi nhận báo cáo tự ghi.",
        saveError: "Chúng tôi không thể lưu ghi chú đó. Vui lòng thử lại.",
        invalid: "Kiểm tra các trường được đánh dấu và thử lại.",
      },
    },
    trials: {
      breadcrumb: "Thử nghiệm lâm sàng",
      pageTitle: "Tìm thử nghiệm lâm sàng",
      resultsExperience: {
        patientContextTemplate: "Kết quả cho {patient}",
        eyebrow: "Kết quả thử nghiệm lâm sàng",
        title: "Thử nghiệm tiềm năng",
        conditionTitleTemplate: "Thử nghiệm tiềm năng cho {condition}",
        snapshotTemplate: "Ảnh chụp hồ sơ bệnh nhân {id} · {date}",
        noCompletedSnapshot: "Chưa có Ảnh chụp hồ sơ bệnh nhân nào hoàn tất",
        reassess: "Đánh giá lại các thử nghiệm tiềm năng",
        refreshTrialResults: "Làm mới kết quả thử nghiệm lâm sàng",
        runCurrentAssessment: "Chạy đánh giá hiện tại",
        runAssessment: "Tìm thử nghiệm tiềm năng",
        execution: {
          ...trialProgressCopy["vi"],
          waiting: "Đang chờ",
          running: "Đang chạy",
          retrying: "Đang thử lại",
          complete: "Hoàn tất",
          needsAttention: "Cần chú ý",
          attemptTemplate: "Lần thử {attempt}",
          priorSnapshotTemplate:
            "Kết quả đã hoàn tất bên dưới sử dụng Ảnh chụp hồ sơ bệnh nhân trước đó từ {date} trong khi các hồ sơ mới hơn đang được đánh giá.",
          failedWithPrior:
            "Lần chạy mới nhất không thể hoàn tất. Kết quả hợp lệ gần nhất vẫn được giữ lại.",
          failedWithoutPrior:
            "Danh sách thử nghiệm tiềm năng hiện không khả dụng vì lần chạy này không thể hoàn tất. Bạn có thể thử lại.",
        },
        legacyWarning:
          "Đánh giá cũ trong lịch sử. Kết quả này không thể so sánh với các đánh giá hiện tại.",
        filters: {
          regionLabel: "Lọc thử nghiệm tiềm năng",
          search: "Tìm kiếm tiêu đề hoặc mã định danh NCT",
          recruitment: "Trạng thái tuyển mộ",
          country: "Quốc gia hoặc địa điểm",
          phase: "Giai đoạn thử nghiệm",
          criterionState: "Trạng thái tiêu chí",
          all: "Tất cả",
          allCriterionStates: "Tất cả trạng thái tiêu chí",
          noKnownConflicts: "Không có xung đột đã biết",
          unresolved: "Tiêu chí chưa giải quyết",
          verifiedConflicts: "Xung đột đã xác minh",
          countTemplate:
            "{filtered}/{total} thử nghiệm tiềm năng · {shortlisted} đã lưu vào danh sách rút gọn",
          reset: "Đặt lại bộ lọc",
          empty: "Không có thử nghiệm tiềm năng nào khớp với bộ lọc đang chọn.",
          noCandidates:
            "Đánh giá này đã hoàn tất nhưng không giữ lại thử nghiệm tiềm năng nào.",
          noResults: "Chưa có kết quả thử nghiệm tiềm năng nào hoàn tất.",
        },
        exports: {
          label: "Xuất kết quả",
          print: "In",
          pdf: "PDF",
          csv: "CSV",
          email: "Gửi email danh sách rút gọn",
          copyShortlist: "Sao chép danh sách rút gọn ({count})",
          copied: "Đã sao chép danh sách rút gọn an toàn.",
          copyFailed: "Không thể sao chép danh sách rút gọn.",
        },
        threeAnswer: {
          portfolioHeading: "Danh mục ưu tiên xem xét",
          portfolioDescription:
            "Một nhóm giới hạn gồm các lựa chọn khả thi và khác biệt đáng kể để xem xét trước.",
          completeHeading: "Toàn bộ nhóm ứng viên được giữ lại",
          whyHeading: "Lý do có thể phù hợp",
          outlookHeading: "Triển vọng sàng lọc",
          siteHeading: "Cơ sở đang tuyển gần nhất",
          confirmationHeading: "Những điểm vẫn cần xác nhận",
          reviewDetails: "Xem chi tiết sàng lọc",
          noConfirmation:
            "Chính sách này không ghi nhận nhu cầu xác nhận quan trọng nào.",
          straightLine: "khoảng cách đường thẳng",
          siteUnavailable: "Không có thông tin khoảng cách đáng tin cậy",
          sourceUpdated: "Nguồn dữ liệu đăng ký được cập nhật",
          locationPrecision: "Độ chính xác của vị trí",
          remoteParticipation: "Tham gia từ xa",
          orderingHeading: "Lý do sắp xếp theo thứ tự này",
          candidateLabelTemplate: "Hạng {rank}: {title} ({identifier})",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "Tất cả triển vọng sàng lọc",
          strongApparentFit: "Có vẻ rất phù hợp",
          possibleFit: "Có thể phù hợp—cần xác nhận",
          knownConflict: "Xung đột đã biết",
          maximumDistance: "Khoảng cách tối đa đến cơ sở (km)",
          freshness: "Độ mới của dữ liệu đăng ký",
          allFreshness: "Tất cả trạng thái độ mới",
          loadFailed:
            "Không thể tải trang ứng viên. Hãy thử lại mà không thay đổi danh sách rút gọn của bạn.",
          loading: "Đang tải ứng viên…",
          loadMore: "Tải thêm",
          englishFallbackNotice:
            "Các nhãn cho ba câu trả lời chính và phần xem xét tự động được dịch bằng máy để đánh giá trong giai đoạn thử nghiệm và chưa được chuyên gia dịch thuật lâm sàng xem xét.",
        },
        rankedTitle: "Thử nghiệm tiềm năng đã xếp hạng",
        rankTemplate: "Hạng {rank}",
        score: {
          label: "Điểm độ phù hợp",
          valueTemplate: "Điểm độ phù hợp {score}/100",
          unavailable: "Không khả dụng ở định dạng đánh giá này",
          explanation:
            "Giá trị sắp xếp theo phương pháp phỏng đoán, không phải xác suất đủ điều kiện.",
        },
        metadata: {
          recruitmentUnavailable: "Chưa báo cáo trạng thái tuyển mộ",
          phaseUnavailable: "Chưa báo cáo giai đoạn",
          locationUnavailable: "Chưa báo cáo địa điểm",
          reviewTierTemplate: "Bậc đánh giá: {tier}",
          freshnessTemplate: "Độ mới của sổ đăng ký: {freshness}",
          registryVersionTemplate: "Phiên bản sổ đăng ký: {version}",
        },
        evidence: {
          why: "Lý do cần bác sĩ lâm sàng xem xét",
          concern: "Mối quan ngại quan trọng",
          confirmation: "Những điểm vẫn cần xác nhận",
          noConflict:
            "Không ghi nhận Xung đột đã xác minh; khả năng đủ điều kiện vẫn chưa được xác nhận.",
          noneRecorded:
            "Không có ghi nhận nào; điều này không khẳng định việc đủ điều kiện.",
          inclusion: "Tiêu chuẩn chọn vào",
          exclusion: "Tiêu chuẩn loại trừ",
          unspecified: "Tiêu chí cũ (không ghi nhận loại)",
          inclusionCountsTemplate:
            "{met} Được hỗ trợ · {notMet} Không được hỗ trợ · {unknown} Cần xem xét",
          exclusionCountsTemplate:
            "{met} Có thể bị loại trừ · {notMet} Đã bác bỏ · {unknown} Cần xem xét",
          unspecifiedCountsTemplate:
            "{met} Khớp · {notMet} Không khớp · {unknown} Cần xem xét",
          inclusionNone:
            "Không có tiêu chuẩn chọn vào nào được đánh giá cho thử nghiệm tiềm năng này.",
          exclusionNone:
            "Không có tiêu chuẩn loại trừ nào được đánh giá cho thử nghiệm tiềm năng này.",
          inclusionKindUnavailable:
            "Kết quả lịch sử này không ghi nhận những phát hiện nào là tiêu chuẩn chọn vào. Hãy chạy một đánh giá hiện tại để phân loại chúng.",
          exclusionKindUnavailable:
            "Kết quả lịch sử này không ghi nhận những phát hiện nào là tiêu chuẩn loại trừ. Hãy chạy một đánh giá hiện tại để phân loại chúng.",
          unspecifiedNone:
            "Không có tiêu chí cũ nào được đánh giá cho thử nghiệm tiềm năng này.",
          inclusionMet: "Được hỗ trợ",
          inclusionNotMet: "Không được hỗ trợ",
          exclusionMet: "Có thể bị loại trừ",
          exclusionNotMet: "Đã bác bỏ",
          needsReview: "Cần xem xét",
          reviewAllTemplate: "Xem xét tất cả phát hiện {kind} ({count})",
          met: "Đạt",
          notMet: "Không đạt",
          unknown: "Chưa rõ",
          missingTemplate: "Thiếu: {items}",
          exclusionConcern:
            "Lưu ý quan trọng: tiêu chuẩn loại trừ này dường như đã thỏa và cần được người có chuyên môn xem xét.",
          inclusionConcern:
            "Lưu ý quan trọng: tiêu chuẩn chọn vào này dường như không đạt và cần được người có chuyên môn xem xét.",
          exclusionConcernSummaryOne:
            "1 tiêu chuẩn loại trừ có thể áp dụng. Hãy xem lại chi tiết với nhóm nghiên cứu thử nghiệm.",
          exclusionConcernSummaryMany:
            "{count} tiêu chuẩn loại trừ có thể áp dụng. Hãy xem lại chi tiết với nhóm nghiên cứu thử nghiệm.",
          inclusionConcernSummaryOne:
            "1 tiêu chuẩn chọn vào bắt buộc có thể không đạt. Hãy xem lại chi tiết với nhóm nghiên cứu thử nghiệm.",
          inclusionConcernSummaryMany:
            "{count} tiêu chuẩn chọn vào bắt buộc có thể không đạt. Hãy xem lại chi tiết với nhóm nghiên cứu thử nghiệm.",
          exactCriterionTemplate: "Tiêu chuẩn đăng ký chính xác · {criterion}",
          noPatientEvidence:
            "Bằng chứng bệnh nhân: chưa ghi nhận cho phát hiện này.",
          patientEvidenceTemplate:
            "Bằng chứng bệnh nhân: {value} · {verification} · {date}",
          restrictedEvidence:
            "Bằng chứng bệnh nhân: bị giới hạn cho đối tượng người xem này.",
        },
        shortlist: "Danh sách rút gọn",
        details: {
          open: "Chi tiết nghiên cứu và hậu cần",
          close: "Đóng chi tiết nghiên cứu",
          description: "Mô tả nghiên cứu",
          descriptionUnavailable:
            "Mô tả nghiên cứu không được ghi nhận trong đánh giá này.",
          sponsor: "Nhà tài trợ",
          sponsorUnavailable: "Không được báo cáo",
          travel: "Thông tin đi lại",
          travelUnavailable:
            "Khoảng cách đi lại và hình thức tham gia từ xa không được báo cáo.",
          interventions: "Can thiệp",
          sites: "Địa điểm và liên hệ",
          registry: "Siêu dữ liệu sổ đăng ký",
          contactFallback: "Liên hệ sổ đăng ký",
        },
        latestAssessmentCard: {
          title: "Đánh giá thử nghiệm tiềm năng",
          description:
            "Mở đánh giá dựa trên bằng chứng mới nhất, bao gồm các bậc xem xét, phát hiện theo tiêu chuẩn, thông tin chưa rõ, điểm mâu thuẫn, địa điểm nghiên cứu, người liên hệ và bản xuất thảo luận. Chỉ hỗ trợ sàng lọc—không phải xác định tính đủ điều kiện.",
          action: "Mở đánh giá mới nhất",
        },
      },
      assessmentPdf: {
        title: "Đánh giá thử nghiệm lâm sàng tiềm năng",
        lifecycle: "Vòng đời:",
        snapshotDate: "Ngày ảnh chụp nhanh thông tin bệnh nhân:",
        coverage: "Độ bao phủ nguồn dữ liệu",
        retainedFailures: "đã giữ lại; thất bại:",
        candidates: "Thử nghiệm tiềm năng",
        relevanceScore: "Điểm mức độ phù hợp:",
        scoreUnavailable: "Không khả dụng trong định dạng đánh giá này",
        scoreTemplate:
          "{score}/100 (phỏng đoán; không phải xác suất đủ điều kiện)",
        freshness: "độ mới:",
        source: "Nguồn:",
        unknowns: "Thông tin chưa rõ:",
        conflicts: "Xung đột đã xác minh:",
        criteria: "Bằng chứng tiêu chí và nguồn gốc:",
        interventions: "Các can thiệp:",
        sites: "Các địa điểm:",
        history: "Lịch sử xem xét của bác sĩ lâm sàng",
        noDispositions: "Chưa có quyết định xem xét nào được ghi nhận.",
        rank: "Thứ hạng",
        whyRelevant: "Lý do thử nghiệm này có thể phù hợp:",
        correctionProposed:
          "Một chỉnh sửa đã được đề xuất; kết quả bất biến của máy không thay đổi.",
        noneRecorded: "chưa có ghi nhận",
        noneReported: "chưa có báo cáo",
        cityUnavailable: "thành phố không khả dụng",
        regionUnavailable: "khu vực không khả dụng",
        countryUnavailable: "quốc gia không khả dụng",
        unavailable: "không khả dụng",
        roleUnavailable: "vai trò không khả dụng",
        nameUnavailable: "tên không khả dụng",
        detailsUnavailable: "chi tiết không khả dụng",
        retrieved: "đã truy xuất",
        checked: "đã kiểm tra",
        notIndependentlyChecked: "chưa được kiểm tra độc lập",
        screeningNotice:
          "Polaris hỗ trợ sàng lọc và thảo luận. Hệ thống không xác nhận tính đủ điều kiện, việc tiếp nhận tham gia, tình trạng còn chỗ tại địa điểm hoặc độ bao phủ toàn cầu đầy đủ. Địa điểm thử nghiệm chịu trách nhiệm và đội ngũ chăm sóc y tế có chuyên môn phải xác minh việc tiếp nhận tham gia.",
        legacyNotice:
          "Đánh giá phiên bản cũ trước đây. Đánh giá này không thể so sánh với các đánh giá hiện tại và không thể đánh giá lại hoặc dùng làm kết quả sàng lọc hiện thời.",
      },
      mobileSummary: {
        text: "Xếp hạng các thử nghiệm lâm sàng hiện tại theo mức độ phù hợp phỏng đoán với chẩn đoán và tiền sử bệnh của bạn.",
        nextStep: "Bắt đầu tìm kiếm phù hợp",
      },
      pageDescriptionTemplate:
        "Khám phá các thử nghiệm lâm sàng được xếp hạng theo mức độ phù hợp với chẩn đoán và tiền sử bệnh của bạn. Sử dụng danh sách này để tạo danh sách rút gọn nhằm thảo luận với bác sĩ lâm sàng.",
      printHeader: {
        title: "Bản xuất thử nghiệm lâm sàng Polaris",
        subtitle: "Danh sách rút gọn thử nghiệm đã chọn",
      },
      matching: {
        title: "Công cụ tìm kiếm thử nghiệm lâm sàng phù hợp",
        statusLabels: {
          pending: "Đang chờ",
          queued: "Trong hàng đợi",
          processing: "Đang xử lý",
          completed: "Hoàn tất",
          failed: "Thất bại",
          idle: "Chưa bắt đầu tìm kiếm phù hợp",
        },
        descriptions: {
          recently: "gần đây",
          completed: "Lần tìm kiếm gần nhất hoàn tất {time}.",
          failed: "Lần thử gần nhất ({time}) gặp sự cố.",
          failedWithError: "Lần thử gần nhất ({time}) gặp sự cố: {error}",
          processing:
            "Quá trình tìm kiếm thử nghiệm phù hợp đang diễn ra—việc này có thể mất vài phút.",
          queued: "Yêu cầu tìm kiếm của bạn đang trong hàng đợi xử lý.",
          idle: "Chạy tìm kiếm thử nghiệm lâm sàng phù hợp để tạo các đề xuất.",
        },
        progressPhases: {
          waiting: "Đang chuẩn bị yêu cầu tìm kiếm phù hợp của bạn…",
          searching: "Đang tìm các nghiên cứu phù hợp trên ClinicalTrials.gov…",
          analyzing: "Đang phân tích {count} thử nghiệm theo hồ sơ của bạn…",
          saving: "Đang hoàn tất kết quả…",
          done: "Đã hoàn tất tìm kiếm phù hợp.",
          error: "Đã xảy ra lỗi khi tìm kiếm phù hợp.",
        },
        matches: {
          singular: "Đã lưu {count} thử nghiệm lâm sàng từ lần chạy gần nhất.",
          plural: "Đã lưu {count} thử nghiệm lâm sàng từ lần chạy gần nhất.",
          none: "Chưa có thử nghiệm lâm sàng nào được lưu.",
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
          rerun: "Chạy lại tìm kiếm phù hợp",
          start: "Bắt đầu tìm kiếm phù hợp",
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
        progressLabel: "Tiến độ tìm kiếm phù hợp",
        paymentRequiredToast:
          "Thêm tín dụng để chạy tìm kiếm hoặc đánh giá thử nghiệm lâm sàng.",
      },
      actions: {
        shareSummaryError:
          "Chọn ít nhất một thử nghiệm lâm sàng để tạo bản tóm tắt chia sẻ.",
        shareSummaryMismatch:
          "Các thử nghiệm lâm sàng đã chọn không còn khả dụng. Hãy làm mới và thử lại.",
        shareSummaryBuildError:
          "Chúng tôi không thể tạo bản tóm tắt của bạn. Vui lòng thử lại.",
        insufficientData:
          "Chúng tôi cần ít nhất một tài liệu hoặc báo cáo tự ghi để chạy tìm kiếm thử nghiệm phù hợp.",
        cloudflareError: "Môi trường Cloudflare không khả dụng.",
        startMatchingError:
          "Không thể bắt đầu tìm kiếm thử nghiệm lâm sàng phù hợp. Vui lòng thử lại.",
        currentAssessmentUnavailable:
          "Đánh giá hiện tại tạm thời không khả dụng. Vui lòng thử lại sau.",
        trialIdRequired: "Cần có ID thử nghiệm lâm sàng",
        nctIdRequired: "Cần có ID NCT",
        trialNotFound: "Không tìm thấy thử nghiệm lâm sàng",
        assessError:
          "Không thể đánh giá thử nghiệm lâm sàng. Vui lòng thử lại.",
        unsupportedAction: "Hành động không được hỗ trợ.",
      },
      shareSummary: {
        titleTemplate: "Danh sách rút gọn thử nghiệm lâm sàng cho {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate:
          "Điểm độ phù hợp theo phương pháp phỏng đoán {score}/100",
        statusTemplate: "Trạng thái: {status}.",
        locationTemplate: "Địa điểm: {location}.",
        sponsorTemplate: "Nhà tài trợ: {sponsor}.",
        matchedTemplate: "Thông tin hồ sơ đã xem xét: {criteria}.",
        missingTemplate: "Tiêu chí chưa rõ hoặc còn thiếu: {items}.",
        footer:
          "Polaris xếp hạng các nghiên cứu bằng phương pháp phỏng đoán; điểm số không phải là xác suất đủ điều kiện. Địa điểm thử nghiệm và bác sĩ lâm sàng của bạn phải xác nhận tính đủ điều kiện dựa trên toàn bộ tiêu chí.",
      },
      toasts: {
        assessmentStarted: "Đã bắt đầu đánh giá. Kết quả sẽ sớm xuất hiện.",
        matchingStarted:
          "Đã bắt đầu tìm kiếm thử nghiệm lâm sàng phù hợp. Chúng tôi sẽ làm mới kết quả ngay khi sẵn sàng.",
      },
      payment: {
        creditsRequiredTitle: "Yêu cầu tín dụng",
        creditsRequiredDesc:
          "Bạn không có đủ tín dụng để chạy tìm kiếm thử nghiệm lâm sàng phù hợp. Mỗi lần phân tích tốn {credits} tín dụng.",
        availableCredits: "Hiện có {count} tín dụng{s}",
        freeRunsLeft:
          "Còn {runs} tín dụng{s_runs} miễn phí ({credits} tín dụng{s} dùng thử)",
        purchaseButton: "Mua tín dụng",
      },
      empty: {
        title: "Tìm kiếm thử nghiệm lâm sàng phù hợp với bạn",
        description:
          "Khi Polaris phân tích hồ sơ sức khỏe của bạn, các thử nghiệm lâm sàng tiềm năng phù hợp với hồ sơ riêng của bạn sẽ xuất hiện tại đây.",
        ctaLabel: "Quay lại tài liệu",
      },
      wizard: {
        eligibility: {
          title: "Đánh giá mức độ phù hợp",
          description:
            "Xem lại các nghiên cứu đã được xếp hạng và thông tin hồ sơ dùng để sắp xếp thứ tự.",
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
        title: "Trình hướng dẫn khám phá thử nghiệm lâm sàng",
        descriptionTemplate:
          "{name}, các kết quả này kết hợp gợi ý từ Polaris với nghiên cứu chuyên sâu. Hãy xem lý do các nghiên cứu được xếp hạng tại đây, kiểm tra các tiêu chí chưa rõ, áp dụng bộ lọc và tạo bản tóm tắt cho nhóm chăm sóc của bạn.",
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
          noCriteria: "Không có thông tin hồ sơ nào được ghi nhận",
          nextSteps: "Tiêu chí chưa rõ hoặc thông tin còn thiếu",
          nothingOutstanding:
            "Không ghi nhận tiêu chí chưa rõ; điều kiện tham gia vẫn chưa được xác nhận",
          matchedOn: "Khớp lúc {time}",
        },
        infoTitle: "Polaris không quyết định điều kiện tham gia thử nghiệm",
        infoDescription:
          "Điểm phù hợp là phương pháp ước tính được dùng để xếp hạng các nghiên cứu từ thông tin hồ sơ hiện có, không phải xác suất đủ điều kiện. Chỉ cơ sở thử nghiệm cùng bác sĩ lâm sàng của bạn mới có thể xác nhận sau khi xem xét toàn bộ tiêu chí tuyển chọn và loại trừ.",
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
        decision: "Nhãn do mô hình tạo",
        rationale: "Lý do",
        score: "Điểm phù hợp ước tính (/100)",
      },
      filterBar: {
        country: "Quốc gia",
        decision: "Quyết định",
        phase: "Giai đoạn",
        exportSelected: "Xuất ({count})",
        exportCsv: "Xuất CSV",
        exportPdf: "Xuất PDF",
        copySelected: "Sao chép ({count} mục)",
        preparing: "Đang chuẩn bị…",
        showingTemplate: "{count} thử nghiệm lâm sàng",
        all: "Tất cả",
      },
      grouping: {
        targeted: "Liệu pháp nhắm trúng đích",
        immunotherapy: "Liệu pháp miễn dịch",
        cell: "Liệu pháp tế bào",
        other: "Các thử nghiệm khác",
        trialCount: "{count} thử nghiệm lâm sàng{s}",
      },
      card: {
        selectAria: "Chọn {title}",
        nctPrefix: "NCT",
        score: "Độ phù hợp ước tính {score}/100",
        recruiting: "Đang tuyển",
        analysis: "Lý do nghiên cứu được xếp hạng tại đây",
        assessNow: "Đánh giá ngay",
        assessing: "Đang đánh giá…",
        matchedCriteria: "Thông tin hồ sơ đã xem xét",
        missingInfo: "Tiêu chí chưa rõ hoặc còn thiếu",
        moreTemplate: "+{count} khác",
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
          decision: "Quyết định",
          status: "Trạng thái",
          all: "Tất cả",
          recruiting: "Đang tuyển",
          statusHint:
            'Bộ lọc "Đang tuyển" ưu tiên hiển thị các thử nghiệm lâm sàng đang tích cực tiếp nhận người tham gia mới.',
        },
        card: {
          sourceRecommendation: "Gợi ý",
          sourceResearch: "Nghiên cứu sâu",
          statusUnknown: "Trạng thái chưa rõ",
          phasePrefix: "Giai đoạn {phase}",
          remote: "Từ xa",
          scoreLabel: "Độ phù hợp ước tính {score}/100",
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
          title: "Tại sao nên chia sẻ bản tóm tắt này?",
          description:
            "Bản tóm tắt này tập hợp các điểm nổi bật của thử nghiệm lâm sàng, điểm phù hợp ước tính, các tiêu chí chưa rõ và chi tiết chính để nhóm chăm sóc xem xét. Bạn cũng có thể cung cấp bản tóm tắt này cho Trợ lý AI Polaris để được hỗ trợ chuẩn bị câu hỏi.",
          openAssistant: "Mở không gian làm việc của Trợ lý AI",
        },
        selectedTrials: "Thử nghiệm đã chọn",
        adjustFilters:
          "Điều chỉnh bộ lọc để xem các thử nghiệm lâm sàng bạn có thể đưa vào bản tóm tắt.",
        summaryPreview: "Xem trước nội dung",
        readyBadge: "Sẵn sàng chia sẻ",
        placeholder:
          'Chọn các thử nghiệm lâm sàng và nhấn "Sao chép tóm tắt" để tạo bản tóm tắt có thể chia sẻ.',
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
          criteria: "Thông tin hồ sơ đã xem xét",
          missingInfo: "Tiêu chí chưa rõ hoặc còn thiếu",
          whyFit: "Lý do nghiên cứu được xếp hạng tại đây",
          doubleCheck: "Tiêu chí đủ điều kiện cần xác nhận",
          participation: "Thông tin cơ bản về việc tham gia",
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
          score: "Điểm phù hợp ước tính",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Khớp lúc",
          source: "Nguồn",
          origin: "Được khớp qua",
          none: "Không có",
          notSpecified: "Chưa xác định",
          matchedCriteria: "Thông tin hồ sơ đã xem xét",
          therapyFocus: "Hướng điều trị",
          therapyFocusUnknown: "Chưa rõ hướng điều trị",
          needsClarification: "Tiêu chí chưa rõ hoặc còn thiếu",
          matchStrength: "Điểm phù hợp ước tính",
          matchedUnknown: "Chưa rõ thời gian khớp",
          criteriaMet: "Đạt",
          criteriaNotMet: "Không đạt",
          criteriaUnclear: "Chưa rõ",
          registryUpdated: "Cập nhật sổ đăng ký {date}",
          scoreBreakdown: "Chi tiết điểm",
        },
        summary: {
          title: "Tóm tắt nhanh",
          description:
            "Các thông tin chính để chia sẻ với người chăm sóc hoặc bác sĩ lâm sàng của bạn.",
        },
        buttons: {
          rerun: "Đánh giá lại",
          assessing: "Đang đánh giá…",
        },
        notes: {
          safety:
            "Polaris không quyết định điều kiện tham gia. Điểm phù hợp không phải là xác suất đủ điều kiện; cơ sở thử nghiệm và bác sĩ lâm sàng của bạn phải xác nhận điều kiện tham gia cũng như các vấn đề hậu cần dựa trên toàn bộ tiêu chí.",
          focus:
            "Chúng tôi ưu tiên các thử nghiệm lâm sàng về liệu pháp nhắm trúng đích, liệu pháp miễn dịch và liệu pháp tế bào trước. Hãy chạy lại đối chiếu nếu có thêm hồ sơ hoặc dấu ấn sinh học mới.",
        },
        fallbacks: {
          rationale:
            "Cơ sở lý luận về mức độ phù hợp sẽ xuất hiện tại đây sau khi Polaris xem xét các thông tin hồ sơ hiện có.",
          noMissing:
            "Không ghi nhận tiêu chí chưa rõ hoặc còn thiếu nào. Điều này không có nghĩa là mọi tiêu chí đều được đáp ứng; cơ sở thử nghiệm và bác sĩ lâm sàng của bạn phải xem xét toàn bộ tiêu chí tuyển chọn và loại trừ.",
        },
        therapyFocus: {
          targeted: "Trọng tâm liệu pháp nhắm trúng đích",
          immunotherapy: "Trọng tâm liệu pháp miễn dịch",
          cell: "Trọng tâm liệu pháp tế bào",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Nghiên cứu",
      pageTitle: "Nghiên cứu",
      mobileSummary: {
        text: "Tìm kiếm nghiên cứu y khoa và nhận tóm tắt có trích dẫn nguồn dựa trên hồ sơ sức khỏe của bạn.",
        nextStep: "Bắt đầu nghiên cứu mới",
      },
      pageDescription:
        "Tìm kiếm nghiên cứu y khoa và nhận bản tóm tắt có trích dẫn nguồn dựa trên câu hỏi và hồ sơ của bạn. Sử dụng tính năng này khi bạn muốn có các trích dẫn để trao đổi với nhóm chăm sóc của mình.",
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
          "Ví dụ: Tìm hiểu các liệu pháp nhắm trúng đích và chiến lược phối hợp cho ung thư vú di căn ER+/HER2- sau khi tiến triển với CDK4/6.",
        button: "Bắt đầu nghiên cứu",
        buttonLoading: "Đang bắt đầu…",
        helper:
          "Chúng tôi sẽ chạy quy trình AI + Google Search trong 3 vòng: bắt đầu rộng, đi sâu vào các manh mối hứa hẹn, sau đó xác thực bằng các nghiên cứu điển hình và thử nghiệm.",
        suggestionsLabel: "Cần cảm hứng?",
        suggestions: [
          "Các lựa chọn điều trị mới nhất cho loại ung thư và giai đoạn của tôi là gì?",
          "So sánh tác dụng phụ và hiệu quả của các lựa chọn thay thế cho phương pháp điều trị hiện tại của tôi.",
          "Kết quả dấu ấn sinh học của tôi có ý nghĩa gì đối với các lựa chọn điều trị?",
          "Khám phá các lựa chọn liệu pháp miễn dịch có sẵn cho tình trạng của tôi.",
        ],
        placeholderTitle: "Bắt đầu tìm kiếm nghiên cứu đầu tiên của bạn",
        placeholderDescription:
          "Hãy cho chúng tôi biết bạn muốn nghiên cứu gì và chúng tôi sẽ chạy quy trình làm việc 3 vòng AI + Google Search cho bạn.",
        badges: {
          geminiWithSearch: "AI + Google Search",
          rounds: "Vòng: 3",
          references: "Tham khảo: trích dẫn nội tuyến + nguồn được chọn lọc",
        },
        toastSuccess:
          "Nghiên cứu đã được đưa vào hàng đợi. Chúng tôi sẽ thông báo cho bạn khi hoàn tất.",
        toastError: "Không thể bắt đầu nghiên cứu. Vui lòng thử lại.",
        paymentRequiredToast: "Thêm tín dụng để bắt đầu một lượt nghiên cứu.",
      },
      previousSearches: {
        title: "Tìm kiếm trước đây",
        description:
          "Chọn một báo cáo để xem kết quả đầy đủ, phân tích từng vòng và tài liệu tham khảo.",
        empty:
          "Chưa có tìm kiếm nào. Hãy bắt đầu tìm kiếm nghiên cứu đầu tiên của bạn ở trên.",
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
          "Chúng tôi cần ít nhất một tài liệu hoặc tự báo cáo để thực hiện tìm kiếm chuyên sâu.",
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
          "Bạn không có đủ tín dụng để thực hiện tìm kiếm chuyên sâu. Mỗi lượt phân tích tốn {credits} tín dụng.",
        available: "{count} tín dụng{s} khả dụng",
        freeTrial:
          "Còn {runs} tín dụng{s_runs} miễn phí ({credits} tín dụng{s_credits} dùng thử miễn phí)",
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
    },
    molecularTumorBoard: {
      breadcrumb: "Hiểu báo cáo gen",
      pageTitle: "Hiểu báo cáo gen",
      mobileSummary: {
        text: "Nhận bản tóm tắt rõ ràng hơn về các báo cáo giải phẫu bệnh và báo cáo gen để giúp bạn chuẩn bị cho lần khám tiếp theo.",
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
        executive: "Tóm tắt lâm sàng tổng quan",
        variants: "Phân tích biến thể & Ý nghĩa sinh học",
        pathway: "Phân tích con đường sinh học",
        therapeutic: "Ý nghĩa điều trị",
        immunotherapy: "Đánh giá liệu pháp miễn dịch",
        cellTherapy: "Đánh giá liệu pháp tế bào",
        hereditary: "Nguy cơ ung thư di truyền",
        references: "Tài liệu tham khảo",
        patientBottomLine: "Kết luận dễ hiểu cho bệnh nhân",
        caseFacts:
          "Thông tin ghi nhận từ báo cáo của bạn (Chỉ dữ kiện thực tế)",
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
        caseFacts: "Dữ kiện",
        keyTakeaways: "Điểm chính",
        variantInterpretation: "Chi tiết biến thể",
        trials: "Thử nghiệm",
        nextSteps: "Bước tiếp",
        uncertainty: "Yếu tố chưa chắc chắn",
      },
      patientOverview: {
        backToOverview: "Quay lại tổng quan",
        disclaimerTitle: "Quan trọng",
        disclaimerDescription:
          "Báo cáo này chỉ mang tính tham khảo và có thể không đầy đủ. Vui lòng xác nhận chi tiết trong các báo cáo gốc và thảo luận với đội ngũ chăm sóc của bạn.",
        summaryTitle: "Giải thích đơn giản",
        summaryDescription:
          "Tóm tắt ngắn dựa trên báo cáo giải phẫu bệnh và báo cáo gen của bạn.",
        summaryEmpty:
          "Chúng tôi không tìm thấy phần tóm tắt ngắn trong báo cáo này. Hãy mở báo cáo đầy đủ để xem chi tiết.",
        factsTitle: "Những gì chúng tôi đọc trong báo cáo của bạn",
        factsDescription:
          "Các phát hiện được trích trực tiếp từ văn bản giải phẫu bệnh/báo cáo gen bạn tải lên.",
        factsEmpty:
          "Không tìm thấy phần dữ kiện thực tế riêng biệt. Hãy mở báo cáo đầy đủ để xem chi tiết.",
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
          "Hỏi về liệu pháp nhắm trúng đích, liệu pháp miễn dịch và các thử nghiệm lâm sàng có thể áp dụng cho tình trạng của bạn.",
          "Hỏi liệu tư vấn di truyền có được khuyến nghị cho bạn hoặc gia đình bạn không.",
        ],
        uncertaintyTitle: "Điều chưa chắc hoặc còn thiếu",
        uncertaintyDescription:
          "Khoảng trống dữ liệu hoặc điểm mơ hồ có thể làm thay đổi diễn giải.",
        uncertaintyEmpty:
          "Không tìm thấy phần thông tin chưa chắc chắn riêng biệt. Hãy mở báo cáo đầy đủ để xem chi tiết.",
        openReferences: "Xem tài liệu tham khảo",
        openClinicalDetails: "Xem báo cáo đầy đủ",
        questionsTitle: "Câu hỏi nên hỏi",
        questionsDescription:
          "Dùng những câu hỏi này để dẫn dắt cuộc thảo luận với đội ngũ của bạn.",
        questions: [
          "Những phát hiện nào quan trọng nhất đối với các quyết định điều trị của tôi?",
          "Có kết quả nào chưa chắc chắn hoặc thiếu dựa trên các báo cáo của tôi không?",
          "Có phát hiện nào gợi ý liệu pháp nhắm trúng đích hoặc thử nghiệm mà tôi nên hỏi không?",
          "Liệu pháp miễn dịch có khả năng mang lại hiệu quả trong trường hợp của tôi không, và vì sao?",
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
          "Vui lòng tải lên cả báo cáo giải phẫu bệnh và báo cáo gen/đột biến.",
        task_id_required: "Cần ID tác vụ.",
        payment_required: "Thêm tín dụng để tạo báo cáo.",
        unknown_error: "Đã xảy ra lỗi không xác định.",
      },
      toasts: {
        started: "Đã bắt đầu diễn giải bệnh lý phân tử.",
        refreshed: "Đã làm mới trạng thái.",
        alreadyLatest: "Báo cáo mới nhất đã khớp với dữ liệu đầu vào hiện tại.",
        failed: "Đã xảy ra lỗi. Vui lòng thử lại.",
        paymentRequired:
          "Thêm tín dụng để tạo báo cáo. Phân tích này sử dụng {credits} tín dụng.",
        copied: "Đã sao chép báo cáo vào bộ nhớ tạm.",
      },
    },
    guidelines: {
      versionTemplate: "Phiên bản {version}",
      versionWithDateTemplate: "Phiên bản {version} ({date})",
      printHeader: {
        title: "Báo cáo phân tích hướng dẫn điều trị Polaris",
        subtitle: "Phân tích tuân thủ hướng dẫn điều trị theo NCCN",
      },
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
          visualImplication: "Ý nghĩa trực quan",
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
          biomarker: "Dấu ấn sinh học",
          result: "Kết quả",
          type: "Loại",
          significance: "Ý nghĩa",
          interaction: "Tương tác",
          missingTest: "Xét nghiệm còn thiếu",
          heritableRiskAnalysis: "Phân tích nguy cơ di truyền",
          familialPattern: "Mô hình di truyền gia đình",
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
            understanding: "Hiểu về dấu ấn sinh học:",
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
              "Hãy yêu cầu các xét nghiệm này ngay với bác sĩ ung bướu. Đây là các xét nghiệm được yêu cầu theo hướng dẫn NCCN để lập kế hoạch điều trị tối ưu.",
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
            title: "Tóm tắt tổng quan",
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
            likelyFamilial: "Có khả năng mang tính gia đình (di truyền)",
            possiblyFamilial: "Có thể mang tính gia đình",
            likelySporadic: "Có khả năng ngẫu phát (không di truyền)",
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
              "Dựa trên phân tích, bạn có thể hưởng lợi từ tư vấn và xét nghiệm di truyền. Điều này giúp xác định các hội chứng ung thư di truyền (như hội chứng Lynch hoặc đột biến BRCA) có thể ảnh hưởng đến quyết định điều trị và khuyến nghị tầm soát cho người thân.",
            caregiver: "Dành cho người chăm sóc của bạn:",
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
            biomarker: "Dấu ấn sinh học",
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
      mobileSummary: {
        text: "Phân tích hồ sơ của bạn bằng AI so với các hướng dẫn chăm sóc tiêu chuẩn để xác định các hướng tối ưu hóa.",
        nextStep: "Chạy phân tích",
      },
      pageDescription:
        "So sánh hồ sơ của bạn với hướng dẫn điều trị tiêu chuẩn (như NCCN) và nhận các câu hỏi để trao đổi với bác sĩ. Hãy sử dụng tính năng này khi bạn đang chuẩn bị cho buổi khám hoặc xem lại kế hoạch điều trị của mình.",
      empty: {
        title: "Đang tiến hành phân tích phác đồ",
        description:
          "Chúng tôi tự động so sánh các liệu pháp được ghi nhận trong hồ sơ của bạn với các phác đồ NCCN ngay khi tài liệu mới xử lý xong. Việc tải lên thêm hồ sơ sẽ giúp bảng đánh giá chính xác hơn.",
        cta: "Mở tài liệu",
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
          askAssistant: "Hỏi trợ lý AI",
          askAssistantToastTitle: "Trợ lý đã sẵn sàng",
          askAssistantToastDesc:
            "Hãy cho trợ lý AI biết bạn muốn tìm hiểu sâu về phác đồ nào và trợ lý sẽ soạn các điểm thảo luận.",
          reviewDocuments: "Xem tài liệu gốc",
          restart: "Phân tích lại",
          restartPending: "Đang phân tích lại…",
          restartToastTitle: "Đã yêu cầu phân tích lại",
          restartToastDescription:
            "Chúng tôi đang tạo lại các phiếu đánh giá NCCN. Hãy làm mới trang này sau một lát để xem kết quả đã cập nhật.",
          restartToastErrorTitle: "Phân tích lại thất bại",
          restartToastErrorDescription:
            "Không thể phân tích lại phác đồ. Vui lòng thử lại sau một phút hoặc liên hệ hỗ trợ.",
          analyzeToastTitle: "Đã bắt đầu phân tích phác đồ",
          analyzeToastDescription:
            "Đang xây dựng lại đánh giá tuân thủ NCCN. Vui lòng làm mới sau ít phút để xem kết quả.",
          analyzeToastErrorTitle: "Không thể bắt đầu phân tích",
          analyzeToastErrorDescription: "Vui lòng thử lại hoặc liên hệ hỗ trợ.",
        },
      },
      card: {
        alignmentLabel: "Mức độ phù hợp",
        updated: "Cập nhật {time}",
        noSummary: "Không có bản tóm tắt.",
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
        analysisReportTitle: "Báo cáo phân tích",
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
        toasts: {
          copied: "Đã sao chép báo cáo vào bảng tạm.",
          copyFailed: "Không thể sao chép báo cáo.",
        },
        actions: {
          copyFullReport: "Sao chép toàn bộ báo cáo",
          printReport: "In báo cáo",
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
        progressAriaLabel: "Tiến trình phân tích",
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
      },
    },
    secondOpinionPage: {
      breadcrumb: "Ý kiến thứ hai",
      metaTitle: "Ý kiến thứ hai độc lập",
      title: "Ý kiến thứ hai độc lập",
      description:
        "Nhận bản đánh giá có cấu trúc về hồ sơ của bạn, nêu bật các câu hỏi cần đặt ra và những điểm cần kiểm tra lại. Hãy sử dụng tính năng này khi bạn muốn có thêm ý kiến đánh giá trước lần khám tiếp theo.",
      languageMismatch: {
        title:
          "Ngôn ngữ phân tích trước đây không còn khớp với tài khoản của bạn",
        description:
          "Ngôn ngữ tài khoản là nguồn sự thật duy nhất. Một số phân tích hướng dẫn/ý kiến thứ hai cũ được tạo bằng ngôn ngữ khác nên bị ẩn tại đây.",
        regenerateButton: "Đến Hướng dẫn để tạo lại",
      },
      printHeader: {
        title: "Báo cáo ý kiến thứ hai Polaris",
        subtitle: "Đánh giá độc lập bằng AI về chẩn đoán và kế hoạch điều trị",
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
              "Dựa trên các dấu ấn sinh học hiện có, có liệu pháp nhắm trúng đích hoặc phương pháp y học chính xác nào đáng cân nhắc không?",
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
          headerTitle: "Ý kiến thứ hai độc lập",
          labels: {
            overallConfidence: "Độ tin cậy tổng thể:",
            diagnosticCertainty: "Mức độ chắc chắn của chẩn đoán:",
          },
          sections: {
            executiveSummaryTitle: "Tóm tắt tổng quan",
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
            title: "📋 Đây là ý kiến thứ hai độc lập",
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
            tradeoffs: "Sự đánh đổi:",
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
            title: "Dấu hiệu cảnh báo",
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
              considerTitle: "Cân nhắc ý kiến y tế thứ hai:",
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
        availableBalance: "{balance} tín dụng{s} khả dụng",
        freeTrialRemaining:
          "Còn {remaining} tín dụng{s_runs} miễn phí ({total} tín dụng{s_credits} dùng thử miễn phí)",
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
        unknown: "Không rõ",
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
        title: "Phân tích ý kiến thứ hai",
        stageLabel: "Tiến độ",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Tiến trình phân tích ý kiến thứ hai",
        estimatedTime: "Quá trình này thường mất 1–2 phút.",
        takingLonger: "Đang mất nhiều thời gian hơn bình thường. Vui lòng đợi…",
        canLeave: "Vẫn đang xử lý. Bạn có thể yên tâm rời khỏi trang này.",
        retryAttemptTemplate: "Thử lại lần {current} / {max}",
        unknownGuideline: "Phân tích diễn giải hướng dẫn",
        stages: {
          queued: {
            title: "Trong hàng đợi",
            description:
              "Phân tích ý kiến thứ hai của bạn sẽ bắt đầu trong giây lát…",
          },
          loadingAnalysis: {
            title: "Đang tải phân tích",
            description:
              "Đang tải phân tích diễn giải hướng dẫn và bối cảnh bệnh nhân…",
          },
          generatingOpinion: {
            title: "Đang tạo ý kiến đánh giá",
            description:
              "Đang phân tích kế hoạch chăm sóc và tạo đánh giá lâm sàng độc lập…",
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
            "Phân tích thất bại. Vui lòng thử lại hoặc liên hệ bộ phận hỗ trợ nếu tình trạng này vẫn tiếp diễn.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Đóng góp nghiên cứu",
      pageTitle: "Đóng góp nghiên cứu",
      pageDescriptionTemplate:
        "{name}, hãy đóng góp cho nghiên cứu đã được phê duyệt theo các điều kiện của bạn. Đồng ý tham gia theo từng chiến dịch, thu hồi bất cứ lúc nào và theo dõi thù lao tại một nơi.",
      nameFallback: "Bệnh nhân",
      summaryCards: {
        earnings: {
          title: "Thu nhập trọn đời",
          helper:
            "Tổng thù lao từ các khoản thanh toán đã đối soát, được tài trợ bởi đối tác trên tất cả chiến dịch.",
        },
        consents: {
          title: "Sự đồng ý đang hoạt động",
          valueTemplate: "{active} / {total}",
          helper:
            "Theo dõi số lượng chiến dịch có thể nhận dữ liệu đã khử nhận dạng của bạn.",
          activeLabel: "Đang hoạt động",
        },
        privacy: {
          title: "Đảm bảo quyền riêng tư",
          helper:
            "Bạn luôn nắm quyền kiểm soát với sự đồng ý tham gia theo từng chiến dịch, quyền kiểm soát thu hồi và lịch sử xuất dữ liệu. Việc phát hành vẫn bị vô hiệu hóa cho đến khi xác thực quyền riêng tư được phê duyệt.",
          bullets: {
            encrypt: "Dữ liệu xuất được mã hóa với liên kết tải có thời hạn.",
            audit:
              "Lịch sử đồng ý, thanh toán và xuất dữ liệu được ghi nhận theo từng chiến dịch.",
            revoke:
              "Thu hồi sự đồng ý sẽ dừng việc chia sẻ trong tương lai ngay lập tức.",
          },
        },
      },
      empty: {
        title: "Không có chiến dịch đóng góp nào khả dụng",
        description:
          "Bạn sẽ thấy các chiến dịch nghiên cứu đủ điều kiện tại đây khi Polaris có đủ dữ liệu có cấu trúc để so khớp với bạn.",
        cta: "Xem lại tài liệu",
      },
      header: {
        matches: "{count} kết quả phù hợp đang hoạt động",
      },
      safety: {
        title: "Bảo đảm an toàn 3 bước",
        bullets: {
          consent: "Sự đồng ý tham gia kiểm soát mọi lượt chia sẻ.",
          payout:
            "Thù lao do đối tác tài trợ minh bạch cho mỗi lần xuất dữ liệu.",
          exports: "Toàn bộ lịch sử xuất dữ liệu & nhật ký kiểm toán.",
        },
      },
      protection: {
        title: "Cách chúng tôi bảo vệ dữ liệu của bạn",
        description:
          "Mọi chiến dịch đều công khai tổ chức tài trợ và các điều khoản thù lao ngay từ đầu. Bạn có thể thu hồi sự đồng ý ngay lập tức và luôn có thể xem lại lịch sử xuất dữ liệu cùng trạng thái thanh toán theo từng chiến dịch.",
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
        badges: {
          consentLogged: "Đã ghi nhận sự đồng ý",
          payoutTracked: "Đã theo dõi thanh toán",
          exportAudited: "Đã kiểm toán lượt xuất",
        },
        assistant: {
          button: "Yêu cầu trợ lý Polaris xem lại văn bản đồng ý",
          toastTitle: "Cần trợ giúp?",
          toastDescription:
            "Trợ lý có thể giúp bạn soạn câu hỏi gửi tới điều phối viên nghiên cứu.",
        },
      },
      cohortMatches: {
        title: "Nhóm nghiên cứu phù hợp",
        description:
          "Hệ thống tự động hàng đêm sẽ so sánh các bộ lọc nhóm nghiên cứu với hồ sơ mới nhất của bạn. Hãy xem lại các kết quả phù hợp bên dưới trước khi cấp quyền đồng ý.",
        empty:
          "Chưa có nhóm nghiên cứu phù hợp. Hãy tải lên hồ sơ mới hoặc kiểm tra lại sau lần làm mới tiếp theo.",
        table: {
          campaign: "Chiến dịch",
          reason: "Lý do phù hợp",
          matchedAt: "Thời điểm khớp",
        },
        unknownCampaign: "Chiến dịch không xác định",
        reasonFallback: "Đáp ứng tiêu chí nhóm nghiên cứu",
      },
      campaigns: {
        title: "Danh sách chiến dịch",
        description:
          "Duyệt qua các chương trình đủ điều kiện, sau đó bật/tắt sự đồng ý bất cứ khi nào bạn cần.",
        organizationFallback: "Nghiên cứu độc lập",
        badge: {
          consented: "Đã đồng ý",
          review: "Xem xét",
        },
        rewardLabel: "Thù lao {amount}",
        descriptionFallback: "Chưa có mô tả.",
      },
      consent: {
        title: "Bảng điều khiển sự đồng ý",
        description:
          "Cấp, xem lại hoặc thu hồi quyền truy cập cho chiến dịch đã chọn. Thay đổi có hiệu lực ngay lập tức.",
        toggleLabel:
          "Cho phép Polaris chia sẻ dữ liệu đã khử nhận dạng cho chiến dịch này.",
        toggleHelper:
          "Bạn có thể thu hồi sự đồng ý ngay lập tức. Thu hồi sẽ dừng các lần xuất trong tương lai và hủy các tác vụ xuất trong hàng đợi.",
        receipt: {
          title: "Biên nhận đồng ý",
          description:
            "Để phục vụ kiểm toán, Polaris lưu trữ mã băm mật mã của biên nhận cho mỗi lần cập nhật sự đồng ý (được lưu giữ vô thời hạn).",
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
        emptyState:
          "Chọn một chiến dịch để quản lý sự đồng ý và xem lại các khoản thanh toán.",
        status: {
          pending: "Chờ xem xét",
          active: "Sự đồng ý đang hoạt động",
          revoked: "Đã thu hồi",
        },
        revocationDialog: {
          title: "Thu hồi sự đồng ý",
          description:
            "Hãy cho chúng tôi biết lý do bạn thu hồi sự đồng ý. Chúng tôi ghi nhận thông tin này cùng với lịch sử thanh toán và xuất dữ liệu để đảm bảo tuân thủ.",
          reasonLabel: "Lý do (không bắt buộc)",
          reasonPlaceholder: "Chia sẻ lý do thu hồi sự đồng ý…",
          recentReferences: "Mã tham chiếu thanh toán gần đây",
          noReferences:
            "Chưa có mã tham chiếu thanh toán. Bạn vẫn có thể thu hồi ngay — thay đổi có hiệu lực ngay lập tức.",
          cancel: "Hủy",
          submit: "Thu hồi sự đồng ý",
          submitting: "Đang thu hồi…",
        },
        rewardLedger: {
          title: "Sổ theo dõi thù lao",
          empty:
            "Chưa có khoản thanh toán nào được ghi nhận. Khi các đợt được đối soát, các mục sẽ xuất hiện tại đây.",
          table: {
            amount: "Số tiền",
            type: "Hình thức",
            status: "Trạng thái",
            notes: "Ghi chú",
          },
        },
        exports: {
          title: "Dòng thời gian minh bạch",
          empty:
            "Chưa có lần xuất dữ liệu nào được thực hiện. Khi dữ liệu được chia sẻ, bạn sẽ thấy các bản ghi kèm theo mã tham chiếu thanh toán.",
          caption: "Lịch sử xuất dữ liệu cho chiến dịch đã chọn",
          table: {
            exported: "Thời gian xuất",
            dataTypes: "Loại dữ liệu",
            records: "Số lượng bản ghi",
            paymentStatus: "Trạng thái thanh toán",
            reference: "Mã tham chiếu",
            download: "Tải xuống",
          },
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
          description:
            "Các khoản thanh toán được xử lý qua hàng đợi thanh toán Polaris. Bạn có thể xem các đợt thanh toán gần nhất bên dưới.",
          empty: "Chưa có đợt thanh toán nào được ghi nhận.",
          caption:
            "Các đợt thanh toán gần đây đã gửi để chi trả thù lao đóng góp",
          table: {
            batch: "Mã đợt",
            processor: "Bên xử lý",
            items: "Số mục",
            submitted: "Ngày gửi",
            status: "Trạng thái",
          },
        },
        payoutReferences: {
          title: "Mã tham chiếu thanh toán gần đây",
          description:
            "Biên lai xuất dữ liệu kèm mã tham chiếu sẽ hiển thị tại đây sau khi các đợt thanh toán được đối soát.",
          copied: "Đã sao chép mã tham chiếu vào bộ nhớ tạm.",
          copiedBadge: "Đã sao chép",
          copyLabel: "Sao chép mã tham chiếu thanh toán {reference}",
          copyError: "Không thể sao chép mã tham chiếu. Vui lòng thử lại.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Đã cấp sự đồng ý",
          grantedDescription:
            "Polaris sẽ bao gồm dữ liệu đã ẩn danh của bạn trong lần xuất tiếp theo.",
          revokedTitle: "Đã thu hồi sự đồng ý",
          revokedDescription:
            "Các lần xuất trong tương lai sẽ dừng ngay lập tức.",
          updateFailedTitle: "Không thể cập nhật sự đồng ý",
        },
        exports: {
          queuedTitle: "Đã đưa vào hàng đợi xuất dữ liệu",
          queuedDescriptionTemplate:
            "Đã đưa {count} bản ghi vào hàng đợi để xuất dữ liệu.",
          queuedDescriptionFallback:
            "Tác vụ xuất dữ liệu đã được đưa vào hàng đợi. Theo dõi bên dưới để biết khi hoàn tất.",
          failedTitle: "Xuất dữ liệu thất bại",
          queueNotConfigured: "Hàng đợi xuất dữ liệu chưa được cấu hình.",
          releaseNotApproved:
            "Xuất dữ liệu nghiên cứu đang tạm dừng cho đến khi hoàn tất xác thực khử nhận dạng độc lập và xem xét phát hành.",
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
        title: "Mẹo đóng góp",
        description: "Luôn nắm quyền kiểm soát với những lời nhắc nhanh này.",
        entries: {
          reviewConsent: {
            title: "Xem lại các tệp PDF đồng ý",
            description:
              "Mỗi chiến dịch đều liên kết với văn bản đồng ý có tính ràng buộc pháp lý. Polaris lưu trữ mọi phiên bản để sẵn sàng phục vụ kiểm toán.",
          },
          trackPayouts: {
            title: "Theo dõi thanh toán",
            description:
              "Các khoản thanh toán đang chờ sẽ chuyển sang trạng thái đã gửi khi tiến trình thanh toán đưa đợt vào hàng đợi. Chúng tôi sẽ thông báo cho bạn tại trang chủ trợ lý.",
          },
          controlExports: {
            title: "Kiểm soát việc xuất dữ liệu",
            description:
              "Bạn có thể tải xuống lịch sử xuất dữ liệu của riêng mình hoặc thu hồi quyền chia sẻ bất kỳ lúc nào. Polaris sẽ tự động cập nhật cho tất cả đối tác.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Kết quả xét nghiệm",
      breadcrumb: "Kết quả xét nghiệm",
      pageTitle: "Kết quả xét nghiệm",
      mobileSummary: {
        text: "Theo dõi kết quả xét nghiệm theo thời gian với phân tích xu hướng và so sánh khoảng tham chiếu.",
        nextStep: "Thêm kết quả mới",
      },
      pageDescription:
        "Kết quả xét nghiệm được trích xuất từ hồ sơ của bạn sẽ tự động xuất hiện tại đây để bạn có thể theo dõi xu hướng và so sánh với khoảng tham chiếu. Thêm kết quả thủ công bất kỳ lúc nào.",
      header: {
        showingTemplate:
          "Đang hiển thị {results} kết quả · tổng cộng {readings} lần đo · {flagged} ngoài khoảng tham chiếu",
        toggleAll: "Hiện tất cả",
        toggleFlaggedOnly: "Chỉ ngoài khoảng tham chiếu",
      },
      empty:
        "Không có kết quả nào cho bộ lọc này. Các tài liệu gần đây sẽ tự động điền vào bảng này—hãy ghi lại kết quả thủ công nếu bạn cần sớm hơn.",
      table: {
        test: "Xét nghiệm",
        biomarker: "Chỉ số sinh học",
        trend: "Xu hướng",
        latestValue: "Giá trị mới nhất",
        referenceRange: "Khoảng tham chiếu",
        date: "Ngày xét nghiệm",
        status: "Trạng thái",
      },
      dateUnknown: "Không rõ ngày",
      uploadedDateDetailTemplate: "Đã tải lên {date}",
      card: {
        readingsCount: "{count} lần đo",
        trendAria: "Biểu đồ xu hướng của {biomarker}",
        viewDescriptionAria: "Xem mô tả về {biomarker}",
        latestValue: "Kết quả mới nhất",
        referenceRange: "Khoảng tham chiếu",
        date: "Ngày đo",
        status: "Trạng thái",
      },
      assistantSummary: {
        emptyNoNumeric:
          "Không có xu hướng kết quả xét nghiệm dạng số để hiển thị. Thêm một giá trị xét nghiệm có số để xem xu hướng.",
        emptyNoReadings:
          "Chưa ghi nhận kết quả xét nghiệm nào. Thêm giá trị xét nghiệm đầu tiên để trợ lý hiển thị xu hướng và cảnh báo.",
        dateLabelTemplate: " vào {date}",
        flaggedOneTemplate:
          "Polaris đã đánh dấu 1 kết quả xét nghiệm. {biomarker} đo được {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris đã đánh dấu {count} kết quả xét nghiệm. {biomarker} đo được {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "Kết quả xét nghiệm này đang có xu hướng trong khoảng tham chiếu. {biomarker} mới nhất ghi nhận {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "Tất cả {count} kết quả xét nghiệm dạng số đều đang có xu hướng trong khoảng tham chiếu. {biomarker} mới nhất ghi nhận {value}{unit}{dateLabel}.",
        notAssessedOneTemplate:
          "Nguồn không cung cấp khoảng tham chiếu, vì vậy Polaris không đánh giá {biomarker} có nằm trong khoảng hay không. Giá trị mới nhất: {value}{unit}{dateLabel}.",
        notAssessedManyTemplate:
          "Nguồn không cung cấp khoảng tham chiếu cho {count} kết quả, vì vậy Polaris không đánh giá chúng có nằm trong khoảng hay không. {biomarker} mới nhất: {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Trạng thái chỉ so sánh giá trị mới nhất với khoảng tham chiếu do nguồn ghi nhận. Màu đỏ biểu thị ngoài khoảng tham chiếu hoặc được nguồn gắn cờ cảnh báo.",
      status: {
        noRange: "Chưa thiết lập khoảng tham chiếu",
        noRangeHelper: "Chưa cung cấp khoảng tham chiếu",
        notAssessed: "Chưa đánh giá",
        notAssessedHelper: "Nguồn không cung cấp khoảng tham chiếu",
        flagged: "Nguồn đánh dấu",
        flaggedHelper: "Nguồn đánh dấu kết quả này là bất thường",
        above: "Vượt khoảng tham chiếu",
        aboveHelper: "Mục tiêu ≤ {max}",
        below: "Dưới khoảng tham chiếu",
        belowHelper: "Mục tiêu ≥ {min}",
        within: "Trong khoảng tham chiếu",
        withinHelper: "Đạt mục tiêu",
        qualitative: "Định tính",
        qualitativeHelper: "Kết quả phi số",
      },
      dialog: {
        trigger: "Thêm kết quả mới",
        title: "Thêm kết quả xét nghiệm",
        description:
          "Ghi lại kết quả xét nghiệm để cập nhật xu hướng và so sánh với khoảng tham chiếu.",
        form: {
          biomarkerLabel: "Xét nghiệm",
          biomarkerPlaceholder: "ví dụ: Hemoglobin hoặc CA 125",
          valueLabel: "Giá trị",
          unitLabel: "Đơn vị",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Khoảng tham chiếu (Tối thiểu)",
          refMaxLabel: "Khoảng tham chiếu (Tối đa)",
          optionalPlaceholder: "Không bắt buộc",
          observedLabel: "Ngày ghi nhận",
          saveButton: "Lưu kết quả",
          saving: "Đang lưu…",
          cancel: "Hủy bỏ",
        },
      },
      toasts: {
        saved: "Đã lưu kết quả xét nghiệm.",
        saveError: "Không thể lưu kết quả xét nghiệm này. Hãy thử lại.",
        invalid: "Vui lòng xem lại các trường được làm nổi bật.",
      },
      categories: {
        trendable: {
          title: "Dấu ấn khối u & xét nghiệm",
          description:
            "Các giá trị số có thể theo dõi xu hướng theo thời gian so với khoảng tham chiếu.",
        },
        molecular: {
          title: "Sinh học phân tử & Di truyền",
          description:
            "Các phát hiện định tính như đột biến, dung hợp gen hoặc dấu ấn IHC.",
        },
        other: {
          title: "Các chỉ số sinh học khác",
          description: "Các kết quả không thuộc các danh mục trên.",
        },
        needsAttention: {
          title: "Cần chú ý",
          description:
            "Kết quả ngoài khoảng tham chiếu hoặc được đánh dấu bất thường trong báo cáo nguồn.",
        },
        cancerBiomarkers: {
          title: "Dấu ấn sinh học ung thư",
          description:
            "Dấu ấn khối u, phát hiện phân tử, IHC, MSI/MMR/TMB, PD-L1 và các kết quả ung thư dòng mầm hoặc tế bào soma.",
        },
        treatmentMonitoring: {
          title: "Theo dõi điều trị",
          description:
            "Công thức máu, thận, gan, điện giải, tuyến giáp, đông máu và các xét nghiệm khác thường được theo dõi trong quá trình chăm sóc ung thư.",
        },
        otherRelevant: {
          title: "Kết quả liên quan khác",
          description:
            "Các kết quả bất thường hoặc liên quan đến chăm sóc không thuộc các phần chính.",
        },
      },
      historyDialog: {
        titleTemplate: "Lịch sử {biomarker}",
        descriptionTemplate: "Đang xem {count} kết quả đo theo thời gian",
        empty: "Không có dữ liệu",
        close: "Đóng lại",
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
        email: "Email",
        sessions: "Phiên đăng nhập",
        password: "Mật khẩu",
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
          deleteDescription: "Xóa vĩnh viễn tài khoản của bạn.",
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
              "Tín dụng không bao giờ hết hạn và có thể được sử dụng cho các phân tích do AI hỗ trợ.",
            cta: "Nạp tín dụng với Stripe",
          },
          history: {
            title: "Giao dịch gần đây",
            description: "10 lần cập nhật tín dụng gần nhất của bạn.",
            empty: "Chưa có giao dịch nào được ghi nhận.",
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
            "Tùy chỉnh giao diện của ứng dụng. Tự động chuyển đổi giữa giao diện ban ngày và ban đêm.",
          largeText: {
            title: "Chữ lớn",
            description:
              "Tăng kích thước chữ và khoảng cách trong toàn bộ ứng dụng.",
          },
        },
        language: {
          title: "Ngôn ngữ",
          description:
            "Thiết lập ngôn ngữ ưu tiên của bạn cho nội dung và bản tóm tắt do AI tạo.",
          hint: "Cài đặt này xác định ngôn ngữ cho nội dung và bản tóm tắt do AI tạo.",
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
            "Bạn có thể kết nối tài khoản của mình với các dịch vụ bên thứ ba bên dưới.",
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
            "Chọn cách Polaris nhắc nhở bạn về các cập nhật chăm sóc.",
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
              "Lời nhắc bao gồm các bản tóm tắt hàng ngày về tài liệu, tóm tắt AI và các kết quả thử nghiệm lâm sàng phù hợp.",
            cadenceLabel: "Tần suất",
            sendTimeLabel: "Thời gian nhắc (UTC)",
            timezoneLabel: "Múi giờ",
            timezoneFootnote:
              "Lựa chọn múi giờ được lưu lại để phục vụ bản địa hóa trong tương lai.",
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
              "Theo dõi lần gửi dự kiến tiếp theo và các lượt gửi gần đây.",
            nextReminder: "Lần nhắc tiếp theo",
            disabled: "Hiện đang tắt nhắc nhở.",
            recentTitle: "Các lượt gửi gần đây",
            recentEmpty: "Chưa có lượt gửi nhắc nhở nào được ghi nhận.",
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
              totalTemplate: "Tổng cộng {count} thông báo",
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
            "Quản lý tùy chọn thông báo qua email và gói đăng ký của bạn.",
          cardTitle: "Cài đặt email",
          cardDescription:
            "Thiết lập cách thức và thời điểm bạn nhận thông báo qua email.",
          save: "Lưu tùy chọn",
          saving: "Đang lưu…",
          unsavedChanges: "Bạn có thay đổi chưa được lưu",
          toasts: {
            saveSuccess: "Đã cập nhật thành công tùy chọn thông báo.",
            saveError: "Không thể cập nhật tùy chọn.",
          },
          enableLabel: "Bật thông báo qua email",
          enableDescription: "Nhận thông báo qua email từ Polaris",
          enableDescriptionTemplate: "Nhận thông báo email tại {email}",
          frequencyLabel: "Tần suất thông báo",
          frequencyHelp: "Chọn tần suất bạn muốn nhận thông báo",
          digestTimeLabel: "Thời gian gửi bản tóm tắt",
          digestTimeHelp: "Bạn muốn nhận bản tóm tắt vào thời gian nào?",
          categoriesLabel: "Danh mục thông báo",
          categoriesDescription: "Chọn các loại thông báo bạn muốn nhận.",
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
            never: "Không bao giờ",
          },
          categories: {
            appointments: {
              name: "Lịch hẹn",
              description: "Nhận thông báo về các cuộc hẹn sắp tới",
            },
            documents: {
              name: "Tài liệu",
              description: "Nhận thông báo khi có tài liệu mới được tải lên",
            },
            messages: {
              name: "Tin nhắn",
              description:
                "Cảnh báo khi có tin nhắn mới từ đội ngũ chăm sóc của bạn",
            },
            biomarkers: {
              name: "Chỉ số sinh học",
              description: "Thông báo về kết quả và cảnh báo chỉ số sinh học",
            },
            tasks: {
              name: "Nhiệm vụ & Lời nhắc",
              description: "Lời nhắc cho các nhiệm vụ và ngày đến hạn",
            },
            system: {
              name: "Thông báo hệ thống",
              description:
                "Các cập nhật hệ thống quan trọng và thông báo tài khoản",
            },
            marketing: {
              name: "Tiếp thị & Cập nhật",
              description: "Cập nhật sản phẩm, mẹo và bản tin",
            },
          },
        },
        password: {
          title: "Mật khẩu",
          changeTitle: "Đổi mật khẩu",
          changeDescription:
            "Nếu bạn đã đặt mật khẩu, bạn có thể cập nhật tại đây. Nếu bạn quên mật khẩu, vui lòng đặt lại ở bên dưới.",
          resetTitle: "Đặt lại mật khẩu",
          resetDescription:
            "Nếu bạn quên mật khẩu, bạn có thể đặt lại tại đây. Ngoài ra, nếu bạn đã đăng ký qua GitHub / Google và các dịch vụ khác, bạn cũng có thể đặt mật khẩu tại đây.",
          resetCta: "Đặt lại mật khẩu ↗",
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
            "Nếu cần thiết, bạn có thể đăng xuất khỏi tất cả các phiên trình duyệt khác. Một số phiên gần đây của bạn được liệt kê bên dưới, nhưng danh sách này có thể chưa đầy đủ. Nếu bạn cho rằng tài khoản của mình đã bị xâm phạm, bạn cũng nên cập nhật mật khẩu.",
          errorLoading: "Lỗi khi tải danh sách phiên.",
          refresh: "Làm mới",
          empty: "Không tìm thấy phiên nào.",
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
        add: "Thêm công việc",
        addPlaceholder: "Thêm vào {column}",
        viewDetails: "Xem chi tiết",
        moveUp: "Di chuyển lên",
        moveDown: "Di chuyển xuống",
        toPreviousColumn: "Sang cột trước",
        toNextColumn: "Sang cột sau",
        dragHandleDescription: "Tay cầm kéo",
        caregiver: "Người chăm sóc",
        unassigned: "Chưa phân công",
        noDueDate: "Không có ngày đến hạn",
        due: "Hạn {date}",
        empty: {
          manage: "Chưa có công việc nào. Hãy thêm để dễ theo dõi.",
          view: "Không có công việc nào trong cột này.",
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
          grab: "Chuyển tiêu điểm đến tay cầm kéo và nhấn Enter hoặc Phím cách để giữ công việc này, sau đó dùng các phím mũi tên để di chuyển. Nhấn Escape để hủy.",
          grabbed:
            "Đã giữ công việc. Dùng các phím mũi tên để di chuyển trong cột hoặc giữa các cột. Nhấn Enter để thả hoặc Escape để hủy.",
        },
        form: {
          title: "Chi tiết công việc",
          currentlyIn: "Hiện ở {column}",
          titleLabel: "Tiêu đề",
          priorityLabel: "Mức độ ưu tiên",
          dueDateLabel: "Ngày đến hạn",
          descriptionLabel: "Mô tả",
          selectPriorityPlaceholder: "Chọn mức ưu tiên",
          saveChanges: "Lưu thay đổi",
          saving: "Đang lưu…",
          saveDueDate: "Lưu ngày đến hạn",
          savingDueDate: "Đang lưu…",
          clearDueDate: "Xóa ngày",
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
          dueDate: "Ngày đến hạn",
          priority: "Mức ưu tiên",
          notSet: "Chưa đặt",
        },
        activity: {
          title: "Lịch sử hoạt động",
          loading: "Đang tải hoạt động…",
          empty: "Chưa có hoạt động nào được ghi lại.",
        },
        assignSelf: "Gán cho tôi",
        clearAssignee: "Bỏ phân công",
        readOnly: {
          titleLabel: "Tiêu đề",
          descriptionLabel: "Mô tả",
          noDetails: "Chưa có thêm chi tiết.",
          notice:
            "Bạn có thể xem công việc này nhưng chỉ người chăm sóc có quyền quản lý mới có thể chỉnh sửa.",
        },
        errors: {
          "patient-id-required": "Cần có ID bệnh nhân.",
          "permission-denied": "Bạn không có quyền quản lý công việc.",
          "title-required": "Cần có tiêu đề công việc.",
          "invalid-column": "Cột không hợp lệ.",
          "invalid-due-date": "Ngày đến hạn không hợp lệ.",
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
};

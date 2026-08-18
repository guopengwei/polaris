// biome-ignore-all lint/style/noNonNullAssertion: locale augmentation mutates guaranteed base branches
import type { TranslationDictionaryOverride } from "../types";
import {
  adminDashboardUiFallback,
  clinicalTrialResultsExperienceFallback,
  patientOverviewMobileSummaryFallback,
} from "./dashboard-ui-fallback";

export const th: TranslationDictionaryOverride = {
  languageName: "ไทย",
  common: {
    home: "หน้าหลัก",
    labels: {
      patient: "ผู้ป่วย",
      you: "คุณ",
      features: "คุณสมบัติ",
      security: "ความปลอดภัย",
    },
    reports: {
      tagline: "เป็นความลับ • สร้างโดย AI • ไม่ใช่คำแนะนำทางการแพทย์",
      anonymousPatient: "ไม่ระบุตัวตน",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "ผู้ป่วย",
        generated: "สร้างเมื่อ",
        reference: "อ้างอิง",
        guideline: "แนวทาง",
        language: "ภาษา",
        model: "โมเดล",
        citations: "การอ้างอิง",
        trials: "การทดลองทางคลินิก",
        status: "สถานะ",
        agent: "เอเจนต์",
        assessment: "การประเมิน",
        complianceScore: "คะแนนการปฏิบัติตาม",
        overallConfidence: "ความเชื่อมั่นโดยรวม",
      },
      markdown: {
        disclaimer:
          "**ข้อสงวนสิทธิ์:** รายงานนี้สร้างโดย Polaris AI เพื่อวัตถุประสงค์ด้านข้อมูลเท่านั้น และไม่ถือเป็นคำแนะนำทางการแพทย์ การวินิจฉัย หรือการรักษา โปรดปรึกษาผู้ให้บริการด้านสุขภาพที่มีคุณสมบัติเสมอ",
      },
      medicalDisclaimer: {
        label: "ข้อสงวนสิทธิ์ทางการแพทย์:",
        text: "รายงานนี้สร้างโดยระบบปัญญาประดิษฐ์ (Polaris) และมีวัตถุประสงค์เพื่อให้ข้อมูลและการศึกษาเท่านั้น ไม่ถือเป็นคำแนะนำทางการแพทย์ การวินิจฉัย หรือการรักษา เนื้อหาที่ให้ไว้ที่นี่ไม่ควรใช้แทนคำแนะนำ การวินิจฉัย หรือการรักษาจากผู้เชี่ยวชาญทางการแพทย์ โปรดขอคำแนะนำจากแพทย์ของคุณหรือผู้ให้บริการด้านสุขภาพที่มีคุณสมบัติสำหรับคำถามใด ๆ เกี่ยวกับภาวะทางการแพทย์ อย่าละเลยคำแนะนำทางการแพทย์จากผู้เชี่ยวชาญหรือชะลอการรับการรักษาเพราะสิ่งที่คุณอ่านในรายงานนี้",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "ผู้ป่วยหรือสมาชิกในครอบครัว",
      caregiver_support: "ทีมผู้ดูแล",
      caregiver_family_doctor: "แพทย์ประจำตัว/แพทย์ครอบครัว",
      caregiver_oncologist: "อายุรแพทย์โรคมะเร็ง",
      admin: "ผู้ดูแลระบบ",
    },
    recommendations: {
      avoid: "หลีกเลี่ยง",
      use_with_caution: "ใช้ด้วยความระมัดระวัง",
      acceptable: "ยอมรับได้",
    },
    actions: {
      contactSupport: "ติดต่อฝ่ายสนับสนุน",
      signIn: "เข้าสู่ระบบ",
      signUp: "สมัครสมาชิก",
      getStarted: "เริ่มต้นใช้งานฟรี",
      startFreeToday: "เริ่มต้นใช้งานฟรีวันนี้",
      seeHowItWorks: "ดูหลักการทำงาน",
      signOut: "ออกจากระบบ",
      save: "บันทึก",
      cancel: "ยกเลิก",
      delete: "ลบ",
      deleteConfirmation: "คุณแน่ใจหรือไม่ว่าต้องการลบ?",
      edit: "แก้ไข",
      view: "ดู",
      download: "ดาวน์โหลด",
      upload: "อัปโหลด",
      search: "ค้นหา",
      filter: "กรอง",
      addFilter: "เพิ่มตัวกรอง",
      export: "ส่งออก",
      remove: "นำออก",
      more: "เพิ่มเติม",
      close: "ปิด",
      confirm: "ยืนยัน",
      submit: "ส่ง",
      continue: "ดำเนินการต่อ",
      back: "กลับ",
      backToHome: "กลับสู่หน้าหลัก",
      clear: "ล้าง",
      goHome: "กลับหน้าหลัก",
      reloadPage: "โหลดหน้าใหม่",
      scrollToTop: "เลื่อนขึ้นด้านบน",
      scrollToBottom: "เลื่อนลงด้านล่าง",
    },
    reportPdfActions: {
      downloadPdf: "ดาวน์โหลด PDF",
      emailReport: "ส่งรายงานทางอีเมล",
      printFallback: "พิมพ์",
      generatingPdf: "กำลังสร้าง PDF...",
      pdfUnavailable: "ไม่มีไฟล์ PDF",
      menuAriaLabel: "การดำเนินการรายงาน",
      emailDialog: {
        title: "ส่งรายงาน PDF ทางอีเมล",
        description: "ส่งสำเนาที่ปลอดภัยของรายงาน PDF นี้ไปยังที่อยู่อีเมล",
        emailLabel: "อีเมลผู้รับ",
        emailPlaceholder: "doctor@example.com",
        cancel: "ยกเลิก",
        send: "ส่งอีเมล",
        sending: "กำลังส่ง...",
        success: "เพิ่มคำขอส่งอีเมลรายงานเข้าคิวเรียบร้อยแล้ว",
        errors: {
          invalidEmail: "โปรดป้อนที่อยู่อีเมลที่ถูกต้อง",
          rateLimited: "มีการร้องขออีเมลสำหรับรายงานนี้มากเกินไป โปรดลองอีกครั้งในภายหลัง",
          reportNotFound: "ไม่พบรายงาน",
          pdfGenerating: "กำลังสร้าง PDF โปรดรอสักครู่แล้วลองใหม่อีกครั้ง",
          pdfUnavailable: "รายงานนี้ไม่มีไฟล์ PDF",
          queueUnavailable: "บริการส่งอีเมลไม่พร้อมใช้งานชั่วคราว โปรดลองอีกครั้งในภายหลัง",
          generic: "ไม่สามารถส่งอีเมลรายงานได้ในขณะนี้",
        },
      },
    },
    a11y: {
      breadcrumb: "เส้นทางนำทาง",
      analysisProgress: "ความคืบหน้าการวิเคราะห์",
      secondOpinionAnalysisProgress: "ความคืบหน้าการวิเคราะห์ความเห็นที่สอง",
    },
    languageSwitcher: {
      label: "ภาษา",
      placeholder: "เลือกภาษา",
    },
    passwordField: {
      show: "แสดงรหัสผ่าน",
      hide: "ซ่อนรหัสผ่าน",
    },
    colorSchemeToggle: {
      toggleLabel: "สลับธีมสี",
      lightTheme: "สว่าง",
      darkTheme: "มืด",
      systemTheme: "ระบบ",
    },
    appLogo: {
      tagline: "เสริมพลังผู้ป่วย",
    },
    avatarCropper: {
      changeImage: "เปลี่ยนรูปภาพ",
      uploadImage: "อัปโหลดรูปภาพ",
      userAvatar: "อวาตาร์ผู้ใช้",
      defaultAvatar: "อวาตาร์เริ่มต้น",
      removeImage: "ลบรูปภาพ",
      uploadImageFile: "อัปโหลดไฟล์รูปภาพ",
      avatarCropperTitle: "เครื่องมือตัดอวาตาร์",
      avatarCropperDescription: "กล่องโต้ตอบเครื่องมือตัดอวาตาร์",
      zoomSlider: "แถบเลื่อนซูม",
      cancel: "ยกเลิก",
      setAvatar: "ตั้งค่าอวาตาร์",
    },
    avatarSelector: {
      currentAvatarAlt: "อวาตาร์ปัจจุบัน",
      fileSizeError: "ขนาดไฟล์ต้องน้อยกว่า {maxSize}",
      fileTypeError: "รองรับเฉพาะไฟล์รูปแบบ .jpg, .jpeg, .png และ .webp",
      changeAvatar: "เปลี่ยนอวาตาร์",
      deleteAvatar: "ลบอวาตาร์",
      addAvatar: "เพิ่มอวาตาร์",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'ไฟล์ "{file}" ไม่ใช่ประเภทไฟล์ที่ยอมรับ',
        maxFilesTemplate: "คุณสามารถอัปโหลดได้สูงสุด {maxFiles} ไฟล์เท่านั้น",
        someFilesTooLargeTemplate: "ไฟล์บางไฟล์มีขนาดเกินขนาดสูงสุด {maxSize}",
        fileTooLargeTemplateSingle: "ไฟล์มีขนาดเกินขนาดสูงสุด {maxSize}",
      },
    },
    aiTipBadge: {
      label: "เคล็ดลับ Polaris",
    },
    status: {
      loading: "กำลังโหลด…",
      saving: "กำลังบันทึก…",
      deleting: "กำลังลบ…",
      signingOut: "กำลังออกจากระบบ…",
      processing: "กำลังประมวลผล…",
      reprocessing: "กำลังประมวลผลซ้ำ…",
      updating: "กำลังอัปเดต…",
      creating: "กำลังสร้าง…",
      success: "สำเร็จ",
      error: "ข้อผิดพลาด",
      warning: "คำเตือน",
      info: "ข้อมูล",
      pending: "รอดำเนินการ",
      ready: "พร้อม",
      failed: "ล้มเหลว",
      archived: "เก็บถาวร",
      open: "เปิด",
      snoozed: "เลื่อนออกไป",
      cleared: "ล้างแล้ว",
      loadingIndicator: "กำลังโหลด…",
    },
    priorities: {
      low: "ต่ำ",
      normal: "ปกติ",
      standard: "มาตรฐาน",
      medium: "ปานกลาง",
      high: "สูง",
      urgent: "ด่วน",
      critical: "วิกฤต",
    },
    messages: {
      pleaseTryAgain: "โปรดลองอีกครั้ง",
      noResultsFound: "ไม่พบผลลัพธ์",
      invalidRequest: "คำขอไม่ถูกต้อง",
      unknown: "ไม่ทราบ",
      unauthorized: "ไม่ได้รับอนุญาต",
      forbidden: "ถูกปฏิเสธ",
      profileIncomplete: "โปรไฟล์ไม่สมบูรณ์",
      tooManyRequests: "มีคำขอมากเกินไป",
      internalServerError: "ข้อผิดพลาดภายในเซิร์ฟเวอร์",
      methodNotAllowed: "ไม่อนุญาตให้ใช้เมธอดนี้",
      invalidJsonPayload: "เพย์โหลด JSON ไม่ถูกต้อง",
      invalidJsonBody: "เนื้อหา JSON ไม่ถูกต้อง",
      templateRequired: "ต้องระบุเทมเพลต",
      patientIdRequired: "ต้องระบุรหัสผู้ป่วย",
      validationFailed: "การตรวจสอบไม่ผ่าน",
      invalidIntent: "อินเทนต์ไม่ถูกต้อง",
      invalidAction: "การกระทำไม่ถูกต้อง",
      invalidColorScheme: "โทนสีไม่ถูกต้อง",
      invalidTextSize: "การตั้งค่าขนาดข้อความไม่ถูกต้อง",
      failedToLoadImage: "ไม่สามารถโหลดรูปภาพได้",
    },
    pageFeedback: {
      ariaLabel: "ความคิดเห็นของหน้า",
      title: "มีประโยชน์ไหม?",
      description:
        "ความคิดเห็นของคุณช่วยให้เราปรับปรุง Polaris ให้ใช้งานง่ายขึ้น โปรดหลีกเลี่ยงการแชร์ข้อมูลทางการแพทย์ส่วนบุคคล",
      thanks: "ขอบคุณ — ช่วยให้เราปรับปรุงได้",
      reasonPrompt: "ปัญหาคืออะไร?",
      actions: {
        yes: "ใช่",
        no: "ไม่ใช่",
        skip: "ข้าม",
      },
      reasons: {
        notSureNext: "ไม่แน่ใจว่าควรทำอะไรต่อ",
        tooConfusing: "สับสน",
        tooTechnical: "เชิงเทคนิคเกินไป",
        missingInfo: "ข้อมูลไม่ครบ",
        bug: "มีบางอย่างทำงานไม่ถูกต้อง",
        other: "อื่นๆ",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "ดูพื้นที่ทำงานของผู้ป่วย",
        viewedSummary: "ดูสรุปผู้ป่วย",
        viewedDocumentsTab: "ดูแท็บเอกสาร",
        viewedMessagesTab: "ดูแท็บข้อความ",
        viewedTasksTab: "ดูแท็บงาน",
        viewedAccessTab: "ดูแท็บการเข้าถึง",
        viewedDocument: "ดูเอกสาร",
        viewedDocumentWithTitle: "ดูเอกสาร: {title}",
        uploadedDocument: "อัปโหลดเอกสาร",
        uploadedDocumentWithTitle: "อัปโหลดเอกสาร: {title}",
        approvedExtraction: "อนุมัติการสกัดข้อมูลด้วย AI",
        approvedExtractionWithTitle: "อนุมัติการสกัดข้อมูลด้วย AI สำหรับ: {title}",
        sentMessage: "ส่งข้อความ",
        markedMessagesRead: "ทำเครื่องหมายว่าอ่านแล้ว",
        markedMessagesReadWithCount: "ทำเครื่องหมายว่าอ่านแล้ว {count} ข้อความ",
        createdTask: "สร้างงาน",
        createdTaskWithTitle: "สร้างงาน: {title}",
        updatedTask: "อัปเดตงาน",
        updatedTaskWithTitle: "อัปเดตงาน: {title}",
        updatedTaskFieldWithTitle: "อัปเดต {field} สำหรับงาน: {title}",
        movedTask: "ย้ายงาน",
        movedTaskWithDetails: 'ย้ายงาน "{title}" จาก {from} ไป {to}',
        changedAccessWithLevels: "เปลี่ยนการเข้าถึงจาก {prev} เป็น {newLevel}",
        updatedPermissions: "อัปเดตสิทธิ์",
        requestedManageAccess: "ขอสิทธิ์จัดการ",
        approvedManageAccessRequest: "อนุมัติคำขอสิทธิ์จัดการ",
        deniedManageAccessRequest: "ปฏิเสธคำขอสิทธิ์จัดการ",
        adjustedCredits: "ปรับเครดิตแล้ว",
        adjustedCreditsWithAmount: "ปรับเครดิตจำนวน {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "เวลา",
        actorName: "ชื่อผู้กระทำ",
        actorEmail: "อีเมลผู้กระทำ",
        actorRole: "บทบาทผู้กระทำ",
        patientName: "ชื่อผู้ป่วย",
        patientEmail: "อีเมลผู้ป่วย",
        action: "การกระทำ",
        resourceType: "ประเภททรัพยากร",
        resourceId: "รหัสทรัพยากร",
        description: "คำอธิบาย",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# สแนปช็อตบริบทผู้ป่วย",
        documentSummaries: "## สรุปเอกสาร",
        selfReports: "## รายงานตนเอง",
        biomarkers: "## ไบโอมาร์กเกอร์",
        timeline: "## ไทม์ไลน์",
        careTasks: "## งานดูแล",
        patientQuestions: "## คำถามของผู้ป่วย",
      },
      tables: {
        selfReports: {
          headers: {
            date: "วันที่",
            category: "หมวดหมู่",
            symptom: "อาการ",
            severity: "ความรุนแรง",
            notes: "หมายเหตุ",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "ไบโอมาร์กเกอร์",
            value: "ค่า",
            flagged: "ทำเครื่องหมาย",
            observed: "วันที่สังเกต",
          },
        },
        timeline: {
          headers: {
            date: "วันที่",
            type: "ประเภท",
            title: "หัวข้อ",
            description: "คำอธิบาย",
          },
        },
        careTasks: {
          headers: {
            status: "สถานะ",
            category: "หมวดหมู่",
            priority: "ลำดับความสำคัญ",
            title: "หัวข้อ",
            due: "กำหนดส่ง",
          },
        },
      },
      defaults: {
        notReported: "ไม่ได้รายงาน",
        unknown: "ไม่ทราบ",
        unknownDate: "วันที่ไม่ทราบ",
        symptomCategory: "อาการ",
        unknownBiomarker: "ไบโอมาร์กเกอร์ไม่ทราบ",
        yes: "ใช่",
        no: "ไม่",
        eventType: "เหตุการณ์",
        untitledEvent: "เหตุการณ์ไม่มีชื่อ",
        done: "เสร็จสิ้น",
        open: "ยังไม่เสร็จ",
        other: "อื่นๆ",
        normalPriority: "ปกติ",
        untitledTask: "งานไม่มีชื่อ",
        dash: "—",
        recent: "ล่าสุด",
        sourceChat: "แชทผู้ช่วย",
        sourceDeepSearch: "ค้นหาเชิงลึก",
        lowConfidenceUploadDateTemplate:
          "ไม่ทราบวันที่ (จัดเก็บภายใต้วันที่อัปโหลด {date} เพื่อให้ตรวจสอบ)",
      },
      documentSummaryUnavailableTemplate: "ยังไม่มีสรุปสำหรับเอกสาร {id}",
      updatedTemplate: " _(อัปเดต {date})_",
    },
    tables: {
      defaults: {
        notReported: "ไม่ได้รายงาน",
        untitledSource: "แหล่งข้อมูลไม่มีชื่อ",
      },
      biomarkers: {
        headers: {
          observed: "วันที่สังเกต",
        },
      },
    },
    shortcuts: {
      heading: "คีย์ลัดแป้นพิมพ์",
      descriptions: {
        goToDashboard: "ไปที่หน้าแรก",
        goToDocuments: "ไปที่เอกสาร",
        goToMessages: "ไปที่ข้อความ",
        goToSettings: "ไปที่การตั้งค่า",
        search: "ค้นหา",
        newDocument: "เอกสารใหม่",
        toggleTheme: "สลับธีม",
        showHelp: "แสดงวิธีใช้",
        formSubmit: "ส่งฟอร์ม",
        formCancel: "ยกเลิก",
        formReset: "รีเซ็ตฟอร์ม",
        table: {
          next: "แถวถัดไป",
          previous: "แถวก่อนหน้า",
          first: "แถวแรก",
          last: "แถวสุดท้าย",
          select: "เลือกแถว",
          open: "เปิดแถว",
        },
      },
    },
    pagination: {
      previous: "ก่อนหน้า",
      next: "ถัดไป",
      goToPrevious: "ไปยังหน้าก่อนหน้า",
      goToNext: "ไปยังหน้าถัดไป",
      morePages: "หน้าถัดไปเพิ่มเติม",
      ariaLabel: "การแบ่งหน้า",
      pageOfTemplate: "หน้า {page} จาก {total}",
    },
    form: {
      name: "ชื่อ",
      email: "อีเมล",
      password: "รหัสผ่าน",
      confirmPassword: "ยืนยันรหัสผ่าน",
      description: "คำอธิบาย",
    },
    commandPalette: {
      title: "พาเลตคำสั่ง",
      description: "ค้นหาคำสั่งเพื่อเรียกใช้งาน…",
    },
    reportViewMode: {
      legend: "โหมดการดูรายงาน",
      modes: {
        simple: {
          label: "แบบเข้าใจง่าย",
          description: "สรุปและขั้นตอนถัดไป",
        },
        clinical: {
          label: "รายละเอียดทางคลินิก",
          description: "รายงานฉบับเต็มและรายละเอียดเชิงเทคนิค",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "มุมมองแบบเข้าใจง่าย",
      clinicalView: "รายละเอียดทางคลินิก",
      overview: "ภาพรวม",
      bottomLine: "ข้อสรุปสำคัญ",
      keyFindings: "ผลสำคัญ",
      priority: "ความสำคัญ",
      certainty: "ความแน่นอน",
      urgentDiscussion: "หัวข้อที่ควรหารือเร่งด่วน",
      dataCompleteness: "ความครบถ้วนของข้อมูล",
      limitations: "ข้อจำกัด",
      evidence: "หลักฐานและแหล่งข้อมูล",
      gaps: "ข้อมูลที่ขาด",
      discussionItems: "คำถามและการดำเนินการ",
      provenance: "ที่มาของข้อมูล",
      generated: "สร้างเมื่อ",
      engine: "ระบบวิเคราะห์",
      promptVersion: "เวอร์ชันคำสั่ง",
      schemaVersion: "เวอร์ชันโครงสร้าง",
      inputSnapshot: "ภาพรวมข้อมูลนำเข้า",
      current: "รายงานปัจจุบัน",
      outdated: "รายงานล้าสมัย",
      unsupported: "ไม่รองรับรุ่นของรายงาน",
      newerData: "มีข้อมูลผู้ป่วยที่ใหม่กว่า",
      upgradeTitle: "รายงานนี้ใช้รูปแบบการวิเคราะห์รุ่นเก่า",
      upgradeDescription:
        "ระบบจะไม่แสดง คัดลอก ส่งอีเมล หรือส่งออกรายงานรุ่นเก่าที่นี่ โปรดอัปเกรดฟรีหนึ่งครั้งซึ่งตรวจสอบย้อนหลังได้ เพื่อสร้างรายงานปัจจุบันจากสแนปช็อตที่ได้รับอนุญาตล่าสุด",
      upgradeAction: "อัปเกรดฟรี",
      upgradeError: "การอัปเกรดยังไม่พร้อม โปรดลองอีกครั้งในอีกสักครู่หรือติดต่อฝ่ายสนับสนุน",
      unsupportedTitle: "รายงานนี้สร้างด้วยรูปแบบที่ใหม่กว่า",
      unsupportedDescription: "โปรแกรมดูปัจจุบันไม่สามารถแสดงรุ่นนี้ได้อย่างปลอดภัย",
      sectionSelector: "ส่วนของรายงาน",
      openSource: "เปิดรายละเอียดแหล่งข้อมูล",
      insufficientEvidence: "หลักฐานที่ตรวจสอบแล้วไม่เพียงพอ",
    },
    aiDataQuality: {
      title: "เกี่ยวกับผลลัพธ์นี้",
      description: "ตรวจสอบอย่างรวดเร็วว่าข้อมูลใดถูกใช้ในการสร้างรายงานนี้",
      fields: {
        updated: "อัปเดต",
        records: "เวชระเบียนที่ใช้",
        sources: "แหล่งข้อมูลวิจัย",
        missing: "ข้อมูลที่ขาด",
        confidence: "ความเชื่อมั่น",
      },
      values: {
        unknown: "ไม่ทราบ",
        recordsTemplate: "{count} รายการ",
        sourcesTemplate: "{count} แหล่ง",
        missingNone: "ไม่พบรายการ",
        missingTemplate: "{count} รายการ",
      },
      warnings: {
        newerDataTitle: "มีข้อมูลใหม่",
        newerDataDescription:
          "คุณมีข้อมูลใหม่กว่าตั้งแต่รายงานนี้ถูกสร้างขึ้น ลองสร้างใหม่อีกครั้ง",
      },
      actions: {
        addRecords: "เพิ่มเวชระเบียน",
      },
      caveat:
        "ไม่ใช่คำแนะนำทางการแพทย์ AI อาจผิดพลาดได้ ใช้เป็นจุดเริ่มต้นและยืนยันกับทีมดูแลของคุณ",
    },
    assistant: {
      conversation: {
        emptyState: {
          title: "ยังไม่มีข้อความ",
          description: "เริ่มการสนทนาเพื่อดูข้อความที่นี่",
        },
      },
      summaryCard: {
        title: "สรุปจากผู้ช่วย",
        online: "ออนไลน์",
        idle: "ว่าง",
        updated: "อัปเดต {relative}",
        updatedFallback: "เพิ่งอัปเดตเมื่อสักครู่",
      },
      ui: {
        quickPrompts: "พรอมป์ต์ด่วน",
        thinking: "กำลังคิด…",
        thoughtShort: "คิดอยู่ไม่กี่วินาที",
        thoughtDuration: "คิดอยู่ {seconds} วินาที",
        usedSourcesTemplate: "ใช้แหล่งข้อมูล {count} แห่ง",
        send: "ส่งข้อความ",
        previousBranch: "สาขาก่อนหน้า",
        nextBranch: "สาขาถัดไป",
        branchPageTemplate: "{current} จาก {total}",
      },
      attachments: {
        addPhotosOrFiles: "เพิ่มรูปภาพหรือไฟล์",
        uploadFiles: "อัปโหลดไฟล์",
        imageLabel: "รูปภาพ",
        fileLabel: "ไฟล์แนบ",
        altFallback: "ไฟล์แนบ",
        removeAttachmentAria: "ลบไฟล์แนบ",
        errors: {
          accept: "ไม่มีไฟล์ที่ตรงกับประเภทที่รองรับ",
          maxFileSize: "ไฟล์ทั้งหมดมีขนาดเกินกำหนด",
          maxFiles: "ไฟล์มากเกินไป บางไฟล์ไม่ได้ถูกเพิ่ม",
        },
      },
      breadcrumb: "ผู้ช่วย",
      heroTitle: "พื้นที่ทำงานผู้ช่วย AI",
      heroDescription:
        "สนทนาต่อเนื่อง ใช้คำสั่งด่วน และรับการตอบกลับจาก AI แบบเรียลไทม์พร้อมการรับรู้บริบทอัจฉริยะ",
      sidebar: {
        title: "การสนทนา",
        description: "กลับไปยังบทสนทนาก่อนหน้าหรือเริ่มใหม่",
        newChatAria: "เริ่มแชทใหม่",
        empty: "ยังไม่มีการสนทนา เริ่มแชทใหม่เพื่อเริ่มต้นการใช้งาน AI ของคุณ",
      },
      header: {
        newConversation: "การสนทนาใหม่",
        updatedAgo: "อัปเดตเมื่อ {distance}",
        readyFirstMessage: "พร้อมรับข้อความแรกของคุณ",
        messagesCount: "{count} ข้อความ",
      },
      input: {
        placeholder: "ถามผู้ช่วยเกี่ยวกับสรุป ขั้นตอนถัดไป หรือการติดตามผล…",
        placeholderGeneric: "คุณต้องการทราบอะไร?",
      },
      toasts: {
        sendFailed: "ส่งข้อความไม่สำเร็จ กรุณาลองอีกครั้ง",
        selectConversation: "กรุณาเลือกการสนทนาก่อนส่งข้อความ",
        waitStreaming: "กรุณารอให้การตอบกลับปัจจุบันเสร็จสิ้น",
      },
      stats: {
        online: "ออนไลน์และพร้อมใช้งาน",
        idle: "ว่าง",
        prompts: "คำถาม",
        responses: "คำตอบ",
        thisWeek: "สัปดาห์นี้",
        flagged: "ถูกตั้งค่าสถานะ",
        biomarkers: "ตัวบ่งชี้ทางชีวภาพ",
        latestDoc: "เอกสารล่าสุด:",
        untitled: "ไม่มีชื่อ",
        nextEvent: "กิจกรรมถัดไป:",
        onDate: "วันที่",
      },
      empty: {
        title: "เริ่มการสนทนาของคุณ",
        description:
          "สอบถามเกี่ยวกับเอกสารของคุณ เตรียมตัวสำหรับการนัดพบแพทย์ หรือขอสรุปสำหรับผู้ดูแล ผู้ช่วย AI พร้อมช่วยเหลือคุณทุกขั้นตอน",
        features: {
          documentAnalysis: "วิเคราะห์เอกสาร",
          visitPreparation: "เตรียมตัวก่อนพบแพทย์",
          healthSummaries: "สรุปสุขภาพ",
          biomarkerInsights: "ข้อมูลเชิงลึกตัวบ่งชี้ทางชีวภาพ",
        },
      },
    },
    sidebar: {
      title: "แถบด้านข้าง",
      mobileDescription: "แสดงแถบด้านข้างสำหรับมือถือ",
      toggleLabel: "เปิด/ปิดแถบด้านข้าง",
    },
    workspace: {
      viewModeLegend: "โหมดมุมมองพื้นที่ทำงาน",
    },
    brand: {
      polarisIconAlt: "ไอคอน Polaris",
      polarisWordmarkAlt: "โลโก้ Polaris",
      google: "Google",
      github: "GitHub",
    },
    search: {
      quickPlaceholder: "ค้นหาด่วน…",
      recent: "ล่าสุด",
    },
  },
  publicUpload: {
    metaTitle: "อัปโหลดบันทึกสุขภาพ",
    title: "อัปโหลดบันทึกสุขภาพ",
    subtitle:
      "{caregiverName} เชิญคุณให้อัปโหลดบันทึกไปยังพื้นที่ทำงานการดูแล Polaris ของคุณ ลิงก์ที่ปลอดภัยนี้จะหมดอายุภายใน 24 ชั่วโมงและอนุญาตให้ส่งได้เพียงครั้งเดียว",
    acceptedNotice: "ข้อตกลงการอัปโหลดใช้กับการส่งครั้งนี้เท่านั้น",
    paymentRequired:
      "ผู้ดูแลต้องเพิ่มเครดิตก่อนจึงจะประมวลผลบันทึกเหล่านี้ได้ โปรดติดต่อผู้ดูแลแล้วลองอีกครั้งภายหลัง",
    unavailable: {
      title: "ลิงก์อัปโหลดนี้ไม่พร้อมใช้งาน",
      message:
        "ลิงก์อาจหมดอายุ ถูกใช้ไปแล้ว ถูกเพิกถอน หรือป้อนไม่ถูกต้อง โปรดขอลิงก์อัปโหลดใหม่จากผู้ดูแล",
    },
    agreement: {
      title: "ข้อตกลงการอัปโหลด",
      description: "โปรดตรวจสอบและยอมรับก่อนอัปโหลดเอกสารผ่านลิงก์นี้",
      checkboxLabel:
        "ฉันยืนยันว่าฉันได้รับอนุญาตให้ส่งเอกสารเหล่านี้ และยอมรับว่า Polaris อาจจัดเก็บและวิเคราะห์เอกสารเหล่านี้เท่าที่จำเป็นสำหรับพื้นที่ทำงานการดูแลของผู้ป่วยรายนี้เท่านั้น ข้อตกลงนี้ใช้กับการส่งครั้งนี้เท่านั้น และไม่อนุญาตให้ใช้เพื่อการวิจัยหรือการปรับปรุงโมเดล",
      requiredMessage: "ยอมรับข้อตกลงการอัปโหลดก่อนเพิ่มไฟล์",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | ผู้ช่วยด้านสุขภาพ AI สำหรับผู้ป่วยและผู้ดูแล",
      description:
        "เสริมพลังเส้นทางการดูแลสุขภาพของคุณด้วย {app}: แนวทางการดูแล การจับคู่การทดลองทางคลินิก ความเห็นที่สองที่ขับเคลื่อนโดยผู้ดูแล การวิจัยเชิงลึก และการสนับสนุนจากคณะกรรมการเนื้องอกระดับโมเลกุล",
      keywords:
        "AI การดูแลสุขภาพ, แนวทางการดูแล, การทดลองทางคลินิก, ความเห็นที่สอง, การวิจัยเชิงลึก, คณะกรรมการเนื้องอกระดับโมเลกุล, จัดระเบียบเวชระเบียน, การสนับสนุนผู้ดูแล, Polaris Health",
    },
    hero: {
      badge: "เสริมพลังผู้ป่วยและผู้ดูแล",
      title: "การวิเคราะห์ทางคลินิกเฉพาะบุคคลด้วย AI",
      highlight: "เส้นทางสุขภาพของคุณ ขับเคลื่อนด้วยข้อมูลเชิงลึกจาก AI",
      description:
        "Polaris ช่วยผู้ป่วยและครอบครัวจัดระเบียบเวชระเบียน ทำความเข้าใจแนวทางการดูแล ค้นหาการทดลองทางคลินิก และทำงานร่วมกับผู้ดูแลที่สามารถดำเนินการทบทวนขั้นสูง เช่น ความเห็นที่สอง การวิจัยเชิงลึก และคณะกรรมการเนื้องอกระดับโมเลกุล",
      primaryCta: "เริ่มต้นการเดินทางของคุณ",
      secondaryCta: "Polaris ช่วยคุณได้อย่างไร",
      trustBadges: [
        "เริ่มใช้งานฟรี",
        "รับเครดิตฟรีเมื่อสมัคร",
        "การควบคุมความเป็นส่วนตัวและความปลอดภัยพร้อมตัวเลือกการใช้ข้อมูลที่โปร่งใส",
        "การสนับสนุน R&D แบบสมัครใจ (อาจได้รับค่าตอบแทน)",
      ],
    },
    patients: {
      badge: "สำหรับผู้ป่วยและครอบครัว",
      heading: "เริ่มจากเครื่องมือที่ผู้ป่วยใช้งานได้โดยตรง",
      description:
        "ผู้ป่วยจะได้เส้นทางที่ชัดเจนขึ้นผ่านแนวทางการดูแล การจับคู่การทดลองทางคลินิก และโปรแกรมสนับสนุนการวิจัยแบบสมัครใจ เครื่องมือทบทวนทางคลินิกขั้นสูงยังคงใช้งานได้ผ่านผู้ดูแลที่ได้รับเชิญ",
      cta: "เริ่มต้นการเดินทางของคุณ",
      features: {
        aiCompanion: {
          title: "แนวทางการดูแล",
          description:
            "จับคู่เวชระเบียนของคุณกับเส้นทางแนวทางเวชปฏิบัติที่อิงหลักฐาน ดูว่าข้อมูลใดถูกนำมาใช้ และเปลี่ยนผลลัพธ์ให้เป็นคำถามสำหรับทีมดูแลของคุณ",
        },
        supportTeam: {
          title: "การทดลองทางคลินิก",
          description:
            "ค้นหางานวิจัยที่กำลังรับสมัครซึ่งอาจเหมาะกับการวินิจฉัย ไบโอมาร์กเกอร์ สถานที่ และประวัติการรักษาของคุณ แล้วตรวจสอบรายละเอียดคุณสมบัติก่อนปรึกษาทางเลือกกับแพทย์",
        },
        documentHub: {
          title: "การสนับสนุนการวิจัย",
          description:
            "เลือกแชร์ข้อมูลที่ไม่ระบุตัวตนกับโปรแกรมวิจัยที่ได้รับอนุมัติ ควบคุมความยินยอม และติดตามค่าตอบแทนเมื่อมีแคมเปญ",
        },
      },
    },
    caregivers: {
      badge: "เครื่องมือทางคลินิกสำหรับผู้ดูแลเท่านั้น",
      heading: "การวิเคราะห์สำหรับผู้ดูแลเชื่อมแผนมะเร็งวิทยากับการสนับสนุนรายวัน",
      description:
        "ครอบครัว ผู้สนับสนุน และผู้ดูแลมืออาชีพสามารถทบทวนบริบทแนวทางเนื้องอกของ NCCN ควบคู่กับแนวทางการดูแลสนับสนุนสำหรับผู้ดูแล แล้วเตรียมคำถามและการดูแลที่ปลอดภัยขึ้นร่วมกับผู้ป่วย",
      cta: "เข้าร่วมทีมผู้ดูแล",
      features: {
        guidelineAnalysis: {
          title: "การวิเคราะห์แนวทางสำหรับผู้ดูแล",
          description:
            "ดูการวินิจฉัย ระยะโรค ไบโอมาร์กเกอร์ แนวทางการรักษา และไทม์ไลน์ พร้อมรายการเฝ้าระวังตามคู่มือการดูแล ขั้นตอนเตรียมตัว และคำถามของผู้ดูแล",
        },
        monitor: {
          title: "ความเห็นที่สอง",
          description:
            "ทบทวนเวชระเบียนของผู้ป่วย บริบทของแนวทางเวชปฏิบัติ และแผนการรักษาปัจจุบัน เพื่อระบุทางเลือกอื่น รายละเอียดที่อาจถูกมองข้าม และประเด็นสำหรับพูดคุยกับทีมรักษา",
        },
        coordinate: {
          title: "การวิจัยเชิงลึก",
          description:
            "ดำเนินการวิจัยแบบเจาะจงในคำถามทางคลินิก และรับบทสังเคราะห์พร้อมแหล่งอ้างอิงที่ผู้ดูแลใช้เตรียมนัดหมายหรือการพูดคุยกับผู้เชี่ยวชาญได้",
        },
        assistant: {
          title: "คณะกรรมการเนื้องอกระดับโมเลกุล",
          description:
            "รวมผลพยาธิวิทยาและจีโนมิกส์เป็นการทบทวนแบบมีโครงสร้างเกี่ยวกับไบโอมาร์กเกอร์ การรักษา การทดลอง และหลักฐานที่อาจสำคัญต่อเคส",
        },
        clinicalTrialMatching: {
          title: "การจับคู่การทดลองทางคลินิก",
          description:
            "จับคู่การวินิจฉัย ไบโอมาร์กเกอร์ ที่ตั้ง และประวัติการรักษาของผู้ป่วยกับการศึกษาที่กำลังรับสมัคร จากนั้นทบทวนความเหมาะสมและรายละเอียดคุณสมบัติร่วมกับทีมคลินิก",
        },
      },
    },
    howItWorks: {
      heading: "เริ่มต้นได้ง่าย ๆ",
      description:
        "ไม่ต้องตั้งค่าหรือเรียนรู้สิ่งที่ซับซ้อน เพียงไม่กี่ขั้นตอนก็เริ่มประสานงานการดูแลร่วมกันได้ทันที",
      steps: {
        create: {
          step: "1",
          title: "สร้างบัญชีของคุณ",
          description:
            "สมัครเป็นผู้ป่วยหรือสมาชิกทีมผู้ดูแลได้ง่ายและรวดเร็ว ใช้เวลาไม่ถึงสองนาที",
        },
        connect: {
          step: "2",
          title: "เชื่อมต่อเครือข่ายการดูแลของคุณ",
          description:
            "ผู้ป่วยสามารถเชิญครอบครัว เพื่อน หรือสมาชิกทีมผู้ดูแลให้เข้าร่วมเครือข่าย สมาชิกทีมผู้ดูแลเพียงแค่ตอบรับคำเชิญเพื่อเชื่อมต่อ",
        },
        manage: {
          step: "3",
          title: "จัดการเส้นทางสุขภาพไปด้วยกัน",
          description:
            "เริ่มอัปโหลดเอกสาร ติดตามอาการ ส่งข้อความอย่างปลอดภัย และรับข้อมูลเชิงลึกจาก AI ที่เป็นประโยชน์จริง",
        },
      },
    },
    cta: {
      heading: "เริ่มจัดระเบียบเส้นทางการดูแลของคุณวันนี้",
      description:
        "ใช้ Polaris จัดระเบียบเวชระเบียน เตรียมคำถาม และสำรวจข้อมูลการทดลองทางคลินิกเพื่อนำไปตรวจสอบกับทีมดูแลและสถานที่ทดลอง",
      primaryCta: "เริ่มต้นใช้งานฟรี",
      secondaryCta: "เข้าสู่ระบบ",
      footnote: "เริ่มใช้ฟรี • ไม่ต้องใช้บัตรเครดิต • คุณเป็นผู้กำหนดเอง",
    },
    footer: {
      description:
        "ช่วยให้คุณและคนที่คุณรักจัดระเบียบข้อมูลสุขภาพ เตรียมคำถาม และประสานการติดตามผลกับทีมดูแล",
      product: {
        title: "ผลิตภัณฑ์",
        links: {
          patients: "สำหรับผู้ป่วยและครอบครัว",
          support: "สำหรับทีมผู้ดูแล",
          features: "ฟีเจอร์",
          pricing: "ราคา",
        },
      },
      company: {
        title: "บริษัท",
        links: {
          about: "เกี่ยวกับเรา",
          privacy: "นโยบายความเป็นส่วนตัว",
          terms: "ข้อกำหนดการให้บริการ",
          security: "ความปลอดภัย",
        },
      },
      support: {
        title: "ความช่วยเหลือ",
        links: {
          help: "ศูนย์ช่วยเหลือ",
          contact: "ติดต่อเรา",
        },
      },
      legal:
        "© {year} {app}. Polaris เป็นผลิตภัณฑ์ของ DPATH PTE. LTD. ซึ่งเป็นบริษัทในสิงคโปร์ สงวนลิขสิทธิ์ บริการนี้จัดทำขึ้นเพื่อให้ข้อมูลเท่านั้น ไม่สามารถทดแทนคำแนะนำ การวินิจฉัย หรือการรักษาทางการแพทย์จากผู้เชี่ยวชาญ หากมีข้อสงสัยเกี่ยวกับอาการหรือสุขภาพ โปรดปรึกษาแพทย์หรือผู้ให้บริการด้านสุขภาพที่มีคุณสมบัติเหมาะสมเสมอ",
    },
  },
  emails: {
    footerCopyright: "© 2025 Polaris สงวนลิขสิทธิ์",
    verification: {
      subject: "ยืนยันบัญชี Polaris ของคุณ",
      heroTitle: "ยินดีต้อนรับสู่ Polaris",
      heroSubtitle: "เส้นทางสุขภาพของคุณเริ่มต้นที่นี่",
      heading: "ยืนยันที่อยู่อีเมลของคุณ",
      greeting: "สวัสดีคุณ {name}",
      intro:
        "ขอบคุณที่สมัครสมาชิก Polaris! เพื่อให้การลงทะเบียนเสร็จสมบูรณ์และเริ่มจัดการข้อมูลสุขภาพของคุณ โปรดยืนยันที่อยู่อีเมลของคุณโดยคลิกปุ่มด้านล่าง",
      action: "ยืนยันที่อยู่อีเมล",
      copyInstruction: "หรือคัดลอกและวางลิงก์นี้ลงในเบราว์เซอร์ของคุณ:",
      expiryLabel: "สำคัญ:",
      expiryDetail: "ลิงก์ยืนยันนี้จะหมดอายุใน 24 ชั่วโมงเพื่อความปลอดภัยของคุณ",
      ignore: "หากคุณไม่ได้สร้างบัญชีกับ Polaris โปรดเพิกเฉยต่ออีเมลนี้",
    },
    passwordReset: {
      subject: "รีเซ็ตรหัสผ่าน Polaris ของคุณ",
      heroTitle: "รีเซ็ตรหัสผ่าน",
      heroSubtitle: "รักษาความปลอดภัยบัญชีของคุณ",
      heading: "รีเซ็ตรหัสผ่านของคุณ",
      greeting: "สวัสดีคุณ {name}",
      intro:
        "เราได้รับคำขอให้รีเซ็ตรหัสผ่านบัญชี Polaris ของคุณ หากคุณเป็นผู้ส่งคำขอนี้ โปรดคลิกปุ่มด้านล่างเพื่อสร้างรหัสผ่านใหม่",
      action: "รีเซ็ตรหัสผ่าน",
      copyInstruction: "หรือคัดลอกและวางลิงก์นี้ลงในเบราว์เซอร์ของคุณ:",
      expiryLabel: "แจ้งเตือนความปลอดภัย:",
      expiryDetail: "ลิงก์รีเซ็ตรหัสผ่านนี้จะหมดอายุใน 1 ชั่วโมงเพื่อการป้องกันของคุณ",
      ignore: "หากคุณไม่ได้ขอรีเซ็ตรหัสผ่าน โปรดเพิกเฉยต่ออีเมลนี้ บัญชีของคุณยังคงปลอดภัย",
      supportNote: "หากคุณต้องการความช่วยเหลือเพิ่มเติม โปรดติดต่อทีมผู้ดูแลของเรา",
    },
    taskReminder: {
      common: {
        greeting: "สวัสดีคุณ {name}",
        labels: {
          task: "งาน",
          due: "ครบกำหนด",
          priority: "ลำดับความสำคัญ",
          category: "หมวดหมู่",
          notes: "บันทึก",
          createdBy: "สร้างโดย",
        },
        cta: "ดูงาน",
        signature: "ขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      created: {
        subject: "งานใหม่: {title}",
        heading: "เพิ่มงานใหม่แล้ว",
        intro: "มีการเพิ่มงานใหม่แล้ว:",
        introWithCreator: "มีการเพิ่มงานใหม่โดย {creator}:",
        closing: "คุณสามารถดูและจัดการงานนี้ได้ตลอดเวลา",
      },
      dueSoon: {
        subject: "แจ้งเตือน: {title} ครบกำหนดใน 24 ชั่วโมง",
        heading: "งานใกล้ครบกำหนด",
        intro: "นี่คือการแจ้งเตือนว่างานต่อไปนี้จะครบกำหนดใน 24 ชั่วโมง:",
        closing: "อย่าลืมทำงานนี้ให้เสร็จก่อนกำหนดเวลา!",
      },
      dueUrgent: {
        subject: "ด่วน: {title} ครบกำหนดใน 1 ชั่วโมง",
        heading: "แจ้งเตือนงานด่วน",
        intro: "งานนี้จะครบกำหนดใน 1 ชั่วโมง:",
        closing: "โปรดทำงานนี้ให้เสร็จโดยเร็วที่สุด!",
      },
    },
    templates: {
      message_received: {
        subject: "มีข้อความที่ปลอดภัยใหม่ใน Polaris",
        html: '<div><p>มีข้อความที่ปลอดภัยใหม่รออยู่ใน Polaris</p><p><strong>ส่งเมื่อ:</strong> {{sentTime}}</p><p>เพื่อความเป็นส่วนตัว เนื้อหาข้อความจะดูได้หลังจากลงชื่อเข้าใช้เท่านั้น</p><p><a href="{{messageUrl}}">ดูข้อความที่ปลอดภัย</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "มีข้อความที่ปลอดภัยใหม่รออยู่ใน Polaris (ส่งเมื่อ {{sentTime}})\nเพื่อความเป็นส่วนตัว เนื้อหาข้อความจะดูได้หลังจากลงชื่อเข้าใช้เท่านั้น\nดูข้อความที่ปลอดภัย: {{messageUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}} เชิญคุณเข้าร่วมทีมผู้ดูแล",
        html: '<div><p>สวัสดีคุณ {{caregiverName}}</p><p>{{patientName}} เชิญคุณเข้าร่วมทีมผู้ดูแลบน Polaris</p><p>บทบาท: {{relationship}}</p><p>คำเชิญหมดอายุ: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">ตอบรับคำเชิญ</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{caregiverName}}\n{{patientName}} เชิญคุณเข้าร่วมทีมผู้ดูแล\nบทบาท: {{relationship}}\nคำเชิญหมดอายุ: {{expirationDate}}\nตอบรับ: {{acceptInvitationUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} ตอบรับคำเชิญของคุณแล้ว",
        html: '<div><p>สวัสดีคุณ {{patientName}}</p><p>{{caregiverName}} ตอบรับคำเชิญของคุณแล้ว</p><p>อีเมล: {{caregiverEmail}}</p><p>ความสัมพันธ์: {{relationship}}</p><p><a href="{{caregiversUrl}}">จัดการทีมผู้ดูแล</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{patientName}}\n{{caregiverName}} ตอบรับคำเชิญของคุณแล้ว\nอีเมล: {{caregiverEmail}}\nความสัมพันธ์: {{relationship}}\nจัดการ: {{caregiversUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} ยกเลิกคำเชิญของคุณแล้ว",
        html: "<div><p>สวัสดีคุณ {{caregiverName}}</p><p>{{patientName}} ยกเลิกคำเชิญเข้าร่วมทีมผู้ดูแลแล้ว</p><p>หากคุณสงสัย โปรดติดต่อเขาโดยตรง</p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>",
        text: "สวัสดีคุณ {{caregiverName}}\n{{patientName}} ยกเลิกคำเชิญเข้าร่วมทีมผู้ดูแลแล้ว\nหากคุณสงสัย โปรดติดต่อเขาโดยตรง\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_invitation_resent: {
        subject: "แจ้งเตือน: {{patientName}} เชิญคุณเข้าร่วมทีมผู้ดูแล",
        html: '<div><p>สวัสดีคุณ {{caregiverName}}</p><p>นี่คือการแจ้งเตือนว่า {{patientName}} เชิญคุณเข้าร่วมทีมผู้ดูแล</p><p>บทบาท: {{relationship}}</p><p>คำเชิญหมดอายุ: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">ตอบรับคำเชิญ</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{caregiverName}}\nแจ้งเตือน: {{patientName}} เชิญคุณเข้าร่วมทีมผู้ดูแล\nบทบาท: {{relationship}}\nคำเชิญหมดอายุ: {{newExpirationDate}}\nตอบรับ: {{acceptInvitationUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_permission_updated: {
        subject: "สิทธิ์การเข้าถึงของคุณสำหรับ {{patientName}} ได้รับการอัปเดตแล้ว",
        html: '<div><p>สวัสดีคุณ {{caregiverName}}</p><p>{{patientName}} ได้อัปเดตสิทธิ์การเข้าถึงของคุณแล้ว</p><p>เดิม: {{previousPermission}}</p><p>ใหม่: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">เปิดพื้นที่ทำงานทีมผู้ดูแล</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{caregiverName}}\n{{patientName}} ได้อัปเดตสิทธิ์การเข้าถึงของคุณแล้ว\nเดิม: {{previousPermission}}\nใหม่: {{newPermission}}\nเปิดพื้นที่ทำงาน: {{supportWorkspaceUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_access_revoked: {
        subject: "สิทธิ์การเข้าถึงของคุณสำหรับ {{patientName}} ถูกยกเลิกแล้ว",
        html: "<div><p>สวัสดีคุณ {{caregiverName}}</p><p>{{patientName}} ยกเลิกสิทธิ์การเข้าถึงข้อมูลสุขภาพของเขาแล้ว</p><p>หากคุณสงสัย โปรดติดต่อเขาโดยตรง</p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>",
        text: "สวัสดีคุณ {{caregiverName}}\n{{patientName}} ยกเลิกสิทธิ์การเข้าถึงข้อมูลสุขภาพของเขาแล้ว\nหากคุณสงสัย โปรดติดต่อเขาโดยตรง\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} อนุมัติคำขอสิทธิ์การจัดการของคุณแล้ว",
        html: '<div><p>สวัสดีคุณ {{caregiverName}}</p><p>{{patientName}} อนุมัติคำขอสิทธิ์การจัดการของคุณแล้ว ขณะนี้คุณสามารถจัดการเอกสาร ข้อความ และงานได้</p><p><a href="{{supportWorkspaceUrl}}">เปิดพื้นที่ทำงานทีมผู้ดูแล</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{caregiverName}}\n{{patientName}} อนุมัติคำขอสิทธิ์การจัดการของคุณแล้ว ขณะนี้คุณสามารถจัดการเอกสาร ข้อความ และงานได้\nเปิดพื้นที่ทำงาน: {{supportWorkspaceUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} ปฏิเสธคำขอสิทธิ์การจัดการของคุณ",
        html: '<div><p>สวัสดีคุณ {{caregiverName}}</p><p>{{patientName}} ปฏิเสธคำขอสิทธิ์การจัดการของคุณ คุณยังคงมีสิทธิ์การดูข้อมูลเท่านั้น</p><p><a href="{{supportWorkspaceUrl}}">เปิดพื้นที่ทำงานทีมผู้ดูแล</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{caregiverName}}\n{{patientName}} ปฏิเสธคำขอสิทธิ์การจัดการของคุณ คุณยังคงมีสิทธิ์การดูข้อมูลเท่านั้น\nเปิดพื้นที่ทำงาน: {{supportWorkspaceUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} ขอสิทธิ์การจัดการ",
        html: '<div><p>สวัสดีคุณ {{patientName}}</p><p>{{caregiverName}} ({{caregiverEmail}}) ขอสิทธิ์การเข้าถึงระดับจัดการเพื่อช่วยคัดกรองเอกสารและงาน</p><p><a href="{{dashboardUrl}}">ตรวจสอบคำขอ</a></p><p>หากคุณตอบรับแล้ว โปรดเพิกเฉยต่ออีเมลนี้</p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{patientName}}\n{{caregiverName}} ({{caregiverEmail}}) ขอสิทธิ์การเข้าถึงระดับจัดการเพื่อช่วยคัดกรองเอกสารและงาน\nตรวจสอบคำขอ: {{dashboardUrl}}\nหากคุณตอบรับแล้ว โปรดเพิกเฉยต่ออีเมลนี้\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
      manage_access_request_decision: {
        subject: "คำขอสิทธิ์การจัดการของคุณได้รับการ {{decision}} แล้ว",
        html: '<div><p>สวัสดีคุณ {{caregiverName}}</p><p>คำขอสิทธิ์การจัดการของคุณสำหรับ {{patientName}} ได้รับการ {{decision}} แล้ว</p><p><a href="{{dashboardUrl}}">เปิดพื้นที่ทำงาน</a></p><p>ขอแสดงความนับถือ<br/>ทีมงาน Polaris</p></div>',
        text: "สวัสดีคุณ {{caregiverName}}\nคำขอสิทธิ์การจัดการของคุณสำหรับ {{patientName}} ได้รับการ {{decision}} แล้ว\nเปิดพื้นที่ทำงาน: {{dashboardUrl}}\n\nขอแสดงความนับถือ\nทีมงาน Polaris",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "อีเมล",
      passwordLabel: "รหัสผ่าน",
      nameLabel: "ชื่อ-นามสกุล",
      newPasswordLabel: "รหัสผ่านใหม่",
      confirmPasswordLabel: "ยืนยันรหัสผ่านใหม่",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "กรอกรหัสผ่านของคุณ",
      namePlaceholder: "กรอกชื่อและนามสกุลของคุณ",
      forgotPasswordLink: "ลืมรหัสผ่าน?",
      backToSignIn: "กลับไปหน้าเข้าสู่ระบบ",
      orContinue: "หรือดำเนินการต่อด้วย",
      socialLoginWith: "ดำเนินการต่อด้วย {provider}",
      sessionExpired: "เพื่อความปลอดภัย เซสชันของคุณหมดอายุแล้ว โปรดเข้าสู่ระบบอีกครั้ง",
    },
    signIn: {
      title: "ยินดีต้อนรับกลับมา",
      description: "เข้าสู่ระบบเพื่อใช้งานต่อ",
      button: "เข้าสู่ระบบ",
      buttonLoading: "กำลังเข้าสู่ระบบ…",
      noAccount: "ยังไม่มีบัญชี?",
      noAccountCta: "สมัครสมาชิกเลย",
    },
    signUp: {
      title: "สร้างบัญชีใหม่",
      description:
        "เข้าร่วมชุมชนของเราเพื่อรับข้อมูลเชิงลึกและการสนับสนุนด้านสุขภาพส่วนบุคคล เริ่มต้นใช้งานฟรี",
      roleLegend: "คุณเข้าร่วม Polaris ในฐานะอะไร?",
      roleHelper:
        "ข้อมูลนี้จะช่วยให้เราปรับแต่งประสบการณ์การใช้งานให้เหมาะกับคุณ 'ทีมผู้ดูแล' รวมถึงครอบครัว เพื่อน และผู้ดูแล",
      roles: {
        patient: {
          label: "ฉันเป็นผู้ป่วยหรือสมาชิกครอบครัว",
          description: "กำลังดูแลสุขภาพของตนเองหรือคนในครอบครัว",
        },
        caregiver_support: {
          label: "ฉันเป็นสมาชิกทีมผู้ดูแล",
          description: "คอยช่วยเหลือ ดูแล และสนับสนุนผู้ป่วย",
        },
      },
      button: "สมัครสมาชิก",
      buttonLoading: "กำลังสร้างบัญชี…",
      terms: {
        template: "การดำเนินการต่อแสดงว่าคุณยอมรับ {terms} และ {privacy} ของเรา",
        agreement:
          "ฉันได้อ่านและยอมรับ {terms} และ {privacy} รวมถึงรับทราบ {medicalDisclaimer} แล้ว",
        termsLabel: "ข้อกำหนดการให้บริการ",
        privacyLabel: "นโยบายความเป็นส่วนตัว",
        medicalDisclaimerLabel: "ข้อจำกัดความรับผิดทางการแพทย์",
      },
      hasAccount: "มีบัญชีอยู่แล้ว?",
      hasAccountCta: "เข้าสู่ระบบที่นี่",
    },
    forgotPassword: {
      title: "ลืมรหัสผ่าน?",
      description:
        "ไม่ต้องกังวล เพียงกรอกอีเมลของคุณด้านล่าง เราจะส่งลิงก์สำหรับรีเซ็ตรหัสผ่านไปให้",
      placeholder: "กรอกอีเมลของคุณ",
      button: "ส่งลิงก์รีเซ็ต",
      buttonLoading: "กำลังส่ง…",
      successToast: "ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว!",
    },
    resetPassword: {
      title: "ตั้งรหัสผ่านใหม่",
      description: "สร้างรหัสผ่านใหม่ที่คาดเดายากสำหรับบัญชีของคุณ (อย่างน้อย 8 ตัวอักษร)",
      emailLabel: "ที่อยู่อีเมล",
      button: "รีเซ็ตรหัสผ่าน",
      buttonLoading: "กำลังรีเซ็ต…",
      successToast: "รีเซ็ตรหัสผ่านสำเร็จ! โปรดเข้าสู่ระบบใหม่อีกครั้ง",
    },
    betterError: {
      metaTitle: "ข้อผิดพลาดในการยืนยันตัวตน",
      title: "ข้อผิดพลาดในการยืนยันตัวตน",
      descriptionFallback:
        "เกิดปัญหาระหว่างประมวลผลคำขอของคุณ โปรดลองอีกครั้ง หรือหากปัญหายังคงอยู่ โปรดติดต่อเจ้าของแอป",
      actions: {
        signIn: "ไปที่เข้าสู่ระบบ",
        goHome: "พากลับหน้าหลัก",
      },
      errorCodeTemplate: "รหัสข้อผิดพลาด: {code}",
    },
    completeProfile: {
      titleTemplate: "ยินดีต้อนรับ {name}! มาตั้งค่าโปรไฟล์กัน",
      title: "ยินดีต้อนรับ! มาตั้งค่าโปรไฟล์กัน",
      description:
        "ข้อมูลเพิ่มเติมเพียงเล็กน้อยจะช่วยให้เราปรับแต่งประสบการณ์และเชื่อมต่อคุณกับแหล่งข้อมูลที่เหมาะสมได้ดียิ่งขึ้น",
      roleLegend: "บทบาทหลักของคุณคืออะไร?",
      roleHelper: "เพื่อให้เราเข้าใจรูปแบบการใช้งานของคุณ (สามารถเปลี่ยนแปลงได้ภายหลัง)",
      button: "บันทึกโปรไฟล์",
      buttonLoading: "กำลังบันทึก…",
      errors: {
        agreementRequired: "คุณต้องยอมรับข้อกำหนดและเงื่อนไข",
        saveFailed: "ยังไม่สามารถบันทึกบทบาทของคุณได้ โปรดลองอีกครั้ง",
      },
    },
    errors: {
      invalidFormData: "ข้อมูลแบบฟอร์มไม่ถูกต้อง",
      verifyEmailBeforeSignIn: "โปรดยืนยันอีเมลของคุณก่อนเข้าสู่ระบบ",
      resendEmail: "ส่งอีเมลอีกครั้ง",
      signInFailed: "เข้าสู่ระบบไม่สำเร็จ",
      invalidLoginMethod: "วิธีเข้าสู่ระบบไม่ถูกต้อง",
      unexpectedError: "เกิดข้อผิดพลาดที่ไม่คาดคิด",
      signUpSuccessful: "สมัครสมาชิกสำเร็จ! โปรดตรวจสอบอีเมลเพื่อดูลิงก์ยืนยัน",
      didntReceiveIt: "ไม่ได้รับใช่ไหม?",
    },
    pageTitles: {
      signIn: "เข้าสู่ระบบ",
      signUp: "สมัครสมาชิก",
    },
    resendVerification: {
      title: "ส่งอีเมลยืนยันอีกครั้ง",
      description: "กรอกอีเมลของคุณเพื่อรับลิงก์ยืนยันใหม่",
      emailLabel: "อีเมล",
      emailPlaceholder: "email@example.com",
      submit: "ส่งอีเมลยืนยัน",
      submitting: "กำลังส่ง…",
      tipsTitle: "ยังไม่ได้รับอีเมลใช่ไหม?",
      tips: [
        "ตรวจสอบโฟลเดอร์สแปมหรืออีเมลขยะ",
        "ตรวจสอบว่าอีเมลที่กรอกถูกต้อง",
        "รอสักครู่แล้วลองตรวจสอบอีกครั้ง",
      ],
      alreadyVerified: "ยืนยันแล้วใช่ไหม?",
      signInCta: "เข้าสู่ระบบ",
      success: "ส่งอีเมลยืนยันแล้ว โปรดตรวจสอบกล่องจดหมายและโฟลเดอร์สแปมของคุณ",
      invalidEmail: "โปรดกรอกอีเมลที่ถูกต้อง",
      failedToSend: "ส่งอีเมลยืนยันไม่สำเร็จ โปรดลองอีกครั้ง",
    },
  },
  notFound: {
    title: "ไม่พบหน้า",
    message: "อ๊ะ! ไม่พบหน้าที่คุณต้องการ",
    content: "ไม่พบหน้า",
    detail: "ดูเหมือนว่าหน้าที่คุณค้นหาไม่มีอยู่หรือถูกย้ายไปแล้ว ให้เราพาคุณกลับสู่หน้าหลักดีกว่า",
    pageNotFoundDetail: "ไม่พบหน้าที่ร้องขอ",
  },
  errors: {
    unexpected: "เกิดข้อผิดพลาดที่ไม่คาดคิด",
    notFound404: "404 ไม่พบหน้า",
    error: "ข้อผิดพลาด",
    generic: "เกิดข้อผิดพลาด",
    operationFailed: "การดำเนินการล้มเหลว",
    serverConfiguration: "เกิดข้อผิดพลาดในการกำหนดค่าเซิร์ฟเวอร์ โปรดลองอีกครั้ง",
    boundary: {
      title: "อุ๊ปส์! เกิดข้อผิดพลาด",
      notFoundTitle: "ไม่พบหน้าที่ต้องการ",
      unexpectedDetail: "เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองอีกครั้ง",
      stackTrace: "รายละเอียดข้อผิดพลาด",
    },
  },
  validation: {
    password: {
      required: "ต้องระบุรหัสผ่าน",
      minLength: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร",
      maxLength: "รหัสผ่านต้องน้อยกว่า 32 ตัวอักษร",
    },
    name: {
      required: "ต้องระบุชื่อ",
      minLength: "ชื่อต้องมีอย่างน้อย 3 ตัวอักษร",
    },
    adminName: {
      minLength: "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร",
      maxLength: "ชื่อต้องไม่เกิน 120 ตัวอักษร",
    },
    email: {
      required: "ต้องระบุอีเมล",
      tooLong: "อีเมลต้องมีความยาวไม่เกิน 190 ตัวอักษร",
      invalid: "ที่อยู่อีเมลไม่ถูกต้อง",
    },
    token: {
      required: "ต้องระบุโทเค็น",
    },
    agreement: {
      required: "คุณต้องยอมรับข้อกำหนดและเงื่อนไข",
    },
    auth: {
      invalidProvider: "ระบุผู้ให้บริการเข้าสู่ระบบไม่ถูกต้อง",
      passwordConfirmationMismatch: "รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน",
    },
    todos: {
      titleRequired: "ต้องระบุชื่อภารกิจ",
      titleMinLength: "ชื่อภารกิจต้องมีอย่างน้อย 10 ตัวอักษร",
      titleMaxLength: "ชื่อภารกิจต้องน้อยกว่า 255 ตัวอักษร",
      patientIdRequired: "ต้องมีรหัสผู้ป่วยที่ถูกต้อง",
      dueDateFuture: "วันครบกำหนดต้องอยู่ในอนาคต",
    },
    patientInsights: {
      numberInvalid: "กรุณากรอกตัวเลขที่ถูกต้อง",
      valueRequired: "ต้องระบุค่า",
      observationDateRequired: "ต้องระบุวันที่สังเกต",
      dateInvalid: "กรุณากรอกวันที่ที่ถูกต้อง",
      biomarkerNameRequired: "กรุณากรอกชื่อไบโอมาร์กเกอร์",
      biomarkerNameTooLong: "ชื่อไบโอมาร์กเกอร์ยาวเกินไป",
      unitTooLong: "หน่วยต้องยาวไม่เกิน 24 ตัวอักษร",
      minCannotExceedMax: "ค่าต่ำสุดต้องไม่มากกว่าค่าสูงสุด",
      categoryRequired: "กรุณาเลือกหมวดหมู่",
      categoryTooLong: "หมวดหมู่ยาวเกินไป",
      symptomTooLong: "กรุณาตั้งชื่ออาการให้สั้นลง",
      severityInvalid: "กรุณาเลือกระดับความรุนแรง",
      noteTooLong: "กรุณาจำกัดบันทึกให้น้อยกว่า 2000 ตัวอักษร",
      noteOrSymptomRequired: "กรุณาใส่บันทึกหรืออาการเพื่อบันทึก",
    },
    adminPatients: {
      patientNameRequired: "ต้องระบุชื่อผู้ป่วย",
      patientRequired: "ต้องระบุผู้ป่วย",
      patientIdRequired: "ต้องระบุรหัสผู้ป่วย",
      supportConnectionRequired: "ต้องระบุการเชื่อมต่อทีมผู้ดูแล",
      relationshipIdRequired: "ต้องระบุรหัสความสัมพันธ์",
      keepUnder190: "กรุณาจำกัดให้น้อยกว่า 190 ตัวอักษร",
      languageTooLong: "ภาษาต้องยาวน้อยกว่า 80 ตัวอักษร",
      dateFormatYyyyMmDd: "ใช้รูปแบบ YYYY-MM-DD",
      permissionLevelRequired: "กรุณาเลือกระดับสิทธิ์",
      relationshipTooLong: "ความสัมพันธ์ต้องยาวน้อยกว่า 120 ตัวอักษร",
    },
    file: {
      required: "ต้องระบุไฟล์",
    },
    adminCaregivers: {
      caregiverNameRequired: "กรุณาระบุชื่อผู้ดูแล",
      caregiverRequired: "กรุณาระบุผู้ดูแล",
      caregiverIdRequired: "กรุณาระบุรหัสผู้ดูแล",
      connectionRequired: "กรุณาระบุการเชื่อมต่อ",
      relationshipIdRequired: "กรุณาระบุรหัสการเชื่อมต่อ",
      roleRequired: "กรุณาเลือกบทบาท",
      permissionLevelRequired: "กรุณาเลือกระดับสิทธิ์",
      relationshipTooLong: "ความสัมพันธ์ต้องไม่เกิน 120 ตัวอักษร",
    },
    adminUsers: {
      userIdRequired: "กรุณาระบุรหัสผู้ใช้",
      amountRequired: "กรุณาระบุจำนวน",
      amountInvalid: "กรุณาใส่จำนวนเต็ม",
      amountCannotBeZero: "จำนวนต้องไม่เป็นศูนย์",
      amountTooLarge: "จำนวนมากเกินไป",
      reasonRequired: "กรุณาระบุเหตุผล",
      reasonTooLong: "เหตุผลต้องไม่เกิน 190 ตัวอักษร",
    },
  },
  todos: {
    title: "สิ่งที่ต้องทำ",
    addTask: "เพิ่มงาน",
    viewAllTasks: "ดูงานทั้งหมด",
    createTaskTitle: "สร้างงานใหม่",
    createTaskDescription: "เพิ่มงานใหม่พร้อมรายละเอียด ลำดับความสำคัญ และกำหนดส่ง",
    assignedPatientRequired: "คุณต้องมีผู้ป่วยที่ได้รับมอบหมายก่อนจึงจะสร้างงานได้",
    summary: {
      caughtUp: "ไม่มีงานค้างแล้ว",
      pendingTemplate: "งานที่เปิดอยู่: {pending}",
      pendingOverdueTemplate: "เปิดอยู่: {pending} · เลยกำหนด: {overdue}",
    },
    emptyState: {
      title: "ยังไม่มีงาน",
      description: "เพิ่มงานเพื่อเริ่มติดตามแผนการดูแลของคุณ",
    },
    noTasksFound: "ไม่พบงาน",
    noTasksFoundDetail: "ลองปรับตัวกรองของคุณหรือสร้างงานใหม่",
    filters: {
      allTasks: "งานทั้งหมด",
      overdue: "เกินกำหนด",
      dueToday: "ครบกำหนดวันนี้",
      thisWeek: "สัปดาห์นี้",
      completed: "เสร็จเรียบร้อย",
      allPriorities: "ทุกระดับความสำคัญ",
      urgent: "เร่งด่วน",
      high: "สูง",
      normal: "ปกติ",
      low: "ต่ำ",
      allCategories: "ทุกหมวดหมู่",
      medication: "ยา",
      appointment: "นัดหมาย",
      exercise: "ออกกำลังกาย",
      diet: "อาหาร",
      labWork: "ผลแล็บ",
      other: "อื่น ๆ",
    },
    form: {
      taskTitle: "ชื่องาน",
      taskTitlePlaceholder: "ระบุรายละเอียดงาน",
      priority: "ลำดับความสำคัญ",
      selectPriority: "เลือกลำดับความสำคัญ",
      category: "หมวดหมู่",
      selectCategory: "เลือกหมวดหมู่",
      dueDate: "กำหนดส่ง (ไม่ระบุได้)",
      notes: "หมายเหตุ (ไม่ระบุได้)",
      notesPlaceholder: "เพิ่มรายละเอียดหรือคำแนะนำเพิ่มเติม",
      addTask: "เพิ่มงาน",
      addingTask: "กำลังเพิ่ม…",
      patient: "ผู้ป่วย",
      selectPatient: "เลือกผู้ป่วย",
    },
    item: {
      overdueBy: "เกินกำหนดมาแล้ว",
      due: "ครบกำหนด",
      overdueByTemplate: "เลยกำหนด {distance}",
      dueToday: "ครบกำหนดวันนี้",
      dueTemplate: "ครบกำหนด {distance}",
    },
    errors: {
      patientRequired: "ต้องระบุผู้ป่วย",
      todoNotFound: "ไม่พบงาน",
      accessDenied: "การเข้าถึงถูกปฏิเสธ",
    },
    apiErrors: {
      todoIdRequired: "ต้องระบุรหัสงาน",
    },
  },
  userNav: {
    homePage: "หน้าแรก",
    accountSettings: "ตั้งค่าบัญชี",
    adminPanel: "แผงผู้ดูแลระบบ",
    logout: "ออกจากระบบ",
    avatarAlt: "รูปโปรไฟล์ผู้ใช้",
  },
  admin: {
    nav: {
      dashboard: "หน้าแรก",
      users: "ผู้ใช้",
      patients: "ผู้ป่วย",
      systemSettings: "ตั้งค่าระบบ",
      roles: "บทบาท",
      permissions: "สิทธิ์การใช้งาน",
      settings: "การตั้งค่า",
      cache: "จัดการแคช",
      auditLog: "บันทึกการตรวจสอบ",
      caregivers: "ผู้ดูแล",
    },
    userMenu: {
      accountSettings: "ตั้งค่าบัญชี",
      logout: "ออกจากระบบ",
      avatarAlt: "รูปโปรไฟล์ผู้ใช้",
    },
    cache: {
      description: "จัดการและตรวจสอบประสิทธิภาพและการจัดเก็บแคชของ LLM",
      actions: {
        refresh: "รีเฟรช",
        clearExpired: "ล้างที่หมดอายุ",
        clearAll: "ล้างทั้งหมด",
      },
      dialogs: {
        clearExpired: {
          title: "ล้างรายการที่หมดอายุหรือไม่?",
          description: "ลบแถวแคชที่เลยเวลาหมดอายุแล้ว",
        },
        clearAll: {
          title: "ล้างรายการแคชทั้งหมดหรือไม่?",
          description:
            "ลบรายการแคชของ LLM ทั้งหมด การดำเนินการนี้อาจเพิ่มความหน่วงและค่าใช้จ่ายจนกว่าแคชจะกลับมาอุ่นขึ้น",
        },
        clearNamespace: {
          title: "ล้างเนมสเปซหรือไม่?",
          descriptionTemplate: "การดำเนินการนี้จะลบรายการแคชทั้งหมดใน {namespace}",
        },
      },
      metrics: {
        namespaces: "เนมสเปซ",
        totalEntries: "จำนวนรายการทั้งหมด",
        expiredEntries: "รายการที่หมดอายุ",
        totalSize: "ขนาดรวม",
      },
      table: {
        title: "เนมสเปซของแคช",
        headers: {
          namespace: "เนมสเปซ",
          entries: "รายการ",
          expired: "หมดอายุ",
          size: "ขนาด",
          lastUpdated: "อัปเดตล่าสุด",
          nextExpiry: "หมดอายุถัดไป",
          actions: "การดำเนินการ",
        },
        empty: "ไม่พบรายการแคช",
      },
    },
    patients: {
      pageTitle: "ผู้ป่วย",
      activeRecordsTemplate: {
        singular: "มี 1 ระเบียนที่ใช้งานอยู่",
        pluralTemplate: "มี {count} ระเบียนที่ใช้งานอยู่",
      },
      toasts: {
        deleted: "นำผู้ป่วยออกแล้ว",
        deleteFailed: "ไม่สามารถลบผู้ป่วยได้",
      },
      apiErrors: {
        "email-already-exists": "มีผู้ใช้ที่ใช้อีเมลนี้อยู่แล้ว",
        "email-already-in-use": "มีผู้ใช้อื่นใช้อีเมลนี้อยู่แล้ว",
        "patient-delete-failed": "ลบผู้ป่วยไม่สำเร็จ กรุณาลองอีกครั้งหรือติดต่อฝ่ายสนับสนุน",
        "patient-load-failed": "ไม่สามารถโหลดรายละเอียดผู้ป่วยได้ กรุณาลองใหม่อีกครั้ง",
        "patient-not-found": "ไม่พบผู้ป่วย",
        "support-email-required": "ต้องระบุอีเมลของทีมผู้ดูแล",
        "support-email-not-caregiver": "อีเมลนี้เป็นบัญชีที่ไม่ใช่ผู้ดูแล",
        "support-member-create-failed": "ไม่สามารถสร้างสมาชิกทีมผู้ดูแลได้",
        "support-connection-already-exists": "สมาชิกทีมผู้ดูแลรายนี้มีการเชื่อมต่ออยู่แล้ว",
        "support-connection-load-failed": "ไม่สามารถโหลดการเชื่อมต่อทีมผู้ดูแลได้",
        "support-connection-not-found": "ไม่พบการเชื่อมต่อทีมผู้ดูแล",
      },
      detail: {
        joinedTemplate: "เข้าร่วม {relative}",
        lastUpdatedTemplate: "อัปเดตล่าสุด {relative}",
        supportTeamDescription: "จัดการการเข้าถึงและคำเชิญของทีมผู้ดูแล",
        supportTeamEmpty: "ยังไม่มีสมาชิกทีมผู้ดูแล",
        deleteRecord: "ลบระเบียนผู้ป่วย",
      },
      create: {
        title: "ผู้ป่วยใหม่",
        description: "สร้างระเบียนผู้ป่วยใหม่",
        addPatient: "เพิ่มผู้ป่วย",
        fullName: "ชื่อ-นามสกุล",
        email: "อีเมล",
        preferredName: "ชื่อที่ต้องการให้เรียก",
        preferredLanguage: "ภาษาที่ต้องการ",
        primaryDiagnosis: "การวินิจฉัยหลัก",
        diagnosisStage: "ระยะของโรค",
        careFacility: "สถานพยาบาล",
        oncologyLead: "แพทย์มะเร็งที่ดูแลหลัก",
        dateOfBirth: "วันเกิด",
        cancel: "ยกเลิก",
        create: "สร้างผู้ป่วย",
        creating: "กำลังสร้างผู้ป่วย…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "ไม่บังคับ",
        },
        toasts: {
          added: "เพิ่มผู้ป่วยแล้ว",
          saveFailed: "ไม่สามารถบันทึกข้อมูลผู้ป่วยได้",
        },
      },
      edit: {
        title: "แก้ไขผู้ป่วย",
        description: "อัปเดตข้อมูลผู้ป่วย",
        save: "บันทึกการเปลี่ยนแปลง",
        saving: "กำลังบันทึก…",
        trigger: "แก้ไขโปรไฟล์",
        toasts: {
          updated: "อัปเดตข้อมูลผู้ป่วยแล้ว",
          updateFailed: "ไม่สามารถอัปเดตข้อมูลผู้ป่วยได้",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "สมาชิกทีมผู้ดูแล",
            relationship: "ความสัมพันธ์",
            permissions: "สิทธิ์",
            status: "สถานะ",
            invited: "เชิญแล้ว",
            actions: "การดำเนินการ",
          },
          fallbackSupportMember: "สมาชิกทีมผู้ดูแล",
        },
        removeDialog: {
          title: "นำสมาชิกทีมผู้ดูแลออกหรือไม่?",
          description: "พวกเขาจะสูญเสียการเข้าถึงผู้ป่วยรายนี้ทันที",
        },
        toasts: {
          removed: "นำสมาชิกทีมผู้ดูแลออกแล้ว",
          removeFailed: "ไม่สามารถนำสมาชิกออกได้",
        },
        add: {
          trigger: "เพิ่มสมาชิกทีมสนับสนุน",
          title: "เชิญผู้ดูแล",
          description: "เชื่อมต่อผู้ดูแล สมาชิกในครอบครัว หรือแพทย์กับผู้ป่วยรายนี้",
          fields: {
            relationship: "ความสัมพันธ์ (ไม่บังคับ)",
            permissions: "สิทธิ์การเข้าถึง",
            status: "สถานะ",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "เช่น พี่สาว แพทย์ผู้เชี่ยวชาญด้านมะเร็ง",
            accessLevel: "เลือกระดับ",
            status: "เลือกสถานะ",
          },
          accessLevels: {
            view: "ดูอย่างเดียว",
            edit: "จัดการได้",
          },
          statuses: {
            pending: "รอดำเนินการ",
            accepted: "ยอมรับแล้ว",
            revoked: "ถูกเพิกถอน",
          },
          actions: {
            invite: "เชิญทีมสนับสนุน",
            inviting: "กำลังเชิญ…",
          },
          toasts: {
            added: "เพิ่มสมาชิกทีมสนับสนุนแล้ว",
            addFailed: "ไม่สามารถเพิ่มสมาชิกทีมสนับสนุนได้",
          },
        },
        edit: {
          title: "แก้ไขสิทธิ์การเข้าถึง",
          descriptionTemplate: "ปรับสิทธิ์หรือสถานะสำหรับ {name}",
          supportMemberFallback: "สมาชิกทีมสนับสนุน",
          fields: {
            relationship: "ความสัมพันธ์ (ไม่บังคับ)",
            permissions: "สิทธิ์การเข้าถึง",
            status: "สถานะ",
          },
          placeholders: {
            relationship: "เช่น พี่สาว",
            accessLevel: "เลือกระดับ",
            status: "เลือกสถานะ",
          },
          accessLevels: {
            view: "ดูอย่างเดียว",
            edit: "จัดการได้",
          },
          statuses: {
            pending: "รอดำเนินการ",
            accepted: "ยอมรับแล้ว",
            revoked: "ถูกเพิกถอน",
          },
          actions: {
            save: "บันทึก",
            saving: "กำลังบันทึก…",
          },
          toasts: {
            updated: "อัปเดตสมาชิกทีมสนับสนุนแล้ว",
            updateFailed: "ไม่สามารถอัปเดตสมาชิกทีมสนับสนุนได้",
          },
        },
      },
      table: {
        emptyMessage: "ยังไม่มีผู้ป่วย",
        notAvailable: "—",
        search: {
          placeholder: "ค้นหาด้วยชื่อหรืออีเมล",
          ariaLabel: "ค้นหาผู้ป่วย",
          clearFilterAriaLabel: "ล้างตัวกรอง",
        },
        columns: {
          patient: "ผู้ป่วย",
          diagnosis: "การวินิจฉัย",
          supportTeam: "ผู้ดูแล",
          createdAt: "สร้างเมื่อ",
          preferredTemplate: "ที่ต้องการ: {name}",
        },
        supportTeam: {
          activeTemplate: "ใช้งาน: {count}",
          pendingTemplate: "รอดำเนินการ: {count}",
        },
        actions: {
          open: "เปิด",
          remove: "ลบ",
        },
        deleteDialog: {
          title: "ลบข้อมูลผู้ป่วย?",
          description:
            "การดำเนินการนี้จะลบผู้ป่วย เอกสาร และการเชื่อมต่อกับผู้ดูแลทั้งหมด ไม่สามารถย้อนกลับได้",
          cancel: "ยกเลิก",
          confirm: "ลบ",
        },
      },
    },
    users: {
      table: {
        reservedTemplate: "{count} สำรอง",
        emptyMessage: "ไม่พบผู้ใช้",
        selection: {
          selectAllAria: "เลือกทั้งหมด",
          selectRowAria: "เลือกแถว",
        },
        search: {
          placeholder: "ค้นหาด้วยชื่อ",
          ariaLabel: "ค้นหาด้วยชื่อ",
          clearFilterAriaLabel: "ล้างตัวกรอง",
        },
        actions: {
          adjustCredits: "ปรับเครดิต",
        },
        columns: {
          user: "ผู้ใช้",
          id: "รหัส",
          role: "บทบาท",
          proxyOwner: "เจ้าของตัวแทน",
          proxyStatus: "สถานะตัวแทน",
          status: "สถานะ",
          emailVerified: "ยืนยันอีเมล",
          createdAt: "สร้างเมื่อ",
          credits: "เครดิต",
          rowActions: "การดำเนินการ",
        },
        roles: {
          admin: "ผู้ดูแลระบบ",
          user: "ผู้ใช้",
        },
        status: {
          active: "ใช้งาน",
          banned: "ถูกระงับ",
        },
        proxy: {
          badge: "ตัวแทน",
          ownerLabel: "เจ้าของ",
          noOwner: "ไม่มีเจ้าของ",
          status: {
            proxy: "ตัวแทน",
            regular: "ปกติ",
          },
        },
        emailVerified: {
          verified: "ยืนยันแล้ว",
          notVerified: "ยังไม่ยืนยัน",
        },
        deleteDialog: {
          title: "คุณแน่ใจหรือไม่?",
          descriptionTemplate:
            "การดำเนินการนี้ไม่สามารถย้อนกลับได้ ระบบจะลบผู้ใช้ที่เลือก {count} ราย{suffix}อย่างถาวร",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          reservedTemplate: "{count} สำรอง",
          titleTemplate: "ปรับเครดิตสำหรับ {name}",
          description: "เพิ่มหรือหักเครดิตที่ซื้อ ไม่มีผลต่อเครดิตทดลองใช้ฟรี",
          currentBalance: "ยอมคงเหลือปัจจุบัน",
          amountLabel: "จำนวนที่ปรับ",
          amountHelper: "ใช้จำนวนบวกเพื่อเพิ่มเครดิต หรือจำนวนลบเพื่อหักเครดิต",
          reasonLabel: "เหตุผล",
          reasonPlaceholder: "เช่น เครดิตชดเชยสำหรับระบบขัดข้อง",
          submit: "ดำเนินการปรับ",
          submitting: "กำลังดำเนินการ…",
        },
        toasts: {
          updated: "อัปเดตเครดิตแล้ว",
          updateFailed: "ไม่สามารถอัปเดตเครดิตได้",
        },
        apiErrors: {
          forbidden: "ไม่ได้รับอนุญาต",
          userNotFound: "ไม่พบผู้ใช้",
          insufficientBalance: "เครดิตไม่เพียงพอสำหรับการหัก",
          unknown: "เกิดข้อผิดพลาด",
        },
      },
    },
    dashboard: {
      metaTitle: "หน้าแรก",
      breadcrumb: "หน้าแรก",
      greetingTemplate: "👋 สวัสดี {name}",
      description: "ติดตามการดำเนินงาน มาร์เก็ตเพลส แคมเปญ การส่งออก และการจ่ายเงิน",
      ...adminDashboardUiFallback,
      metrics: {
        totalCampaigns: {
          title: "จำนวนแคมเปญ",
          helper: "โปรแกรมมาร์เก็ตเพลสที่ติดตาม",
        },
        activeConsents: {
          title: "การยินยอมที่ใช้งานอยู่",
          helper: "การยินยอมของผู้ป่วยในทุกแคมเปญ",
        },
        pendingExports: {
          title: "การส่งออกที่รอดำเนินการ",
          helper: "งานที่อยู่ในคิวหรือกำลังประมวลผล",
        },
        pendingPayouts: {
          title: "การจ่ายเงินที่รอดำเนินการ",
          helper: "รายการที่รอการประมวลผล",
        },
      },
      campaignManagement: {
        title: "การจัดการแคมเปญ",
        description: "ตรวจสอบสถานะ สุขภาพของการยินยอม และการจ่ายเงินต่อแคมเปญ",
        headers: {
          campaign: "แคมเปญ",
          reward: "รางวัล",
          consents: "การยินยอม",
          pending: "รอดำเนินการ",
          lastExport: "การส่งออกล่าสุด",
          status: "สถานะ",
          actions: "การดำเนินการ",
        },
        rewardTypeFallback: "บัตรของขวัญ",
        consentsActive: "ใช้งานอยู่",
        consentsRevoked: "ถูกเพิกถอน",
        pendingExportsLabel: "การส่งออก",
        pendingRewardsLabel: "รางวัล",
        lastExportEmpty: "ยังไม่มีการส่งออก",
        statusSelectLabel: "เลือกสถานะแคมเปญ",
        statuses: {
          draft: "ฉบับร่าง",
          active: "ใช้งานอยู่",
          paused: "หยุดชั่วคราว",
          archived: "เก็บถาวร",
          completed: "เสร็จสิ้น",
        },
        queuePayouts: {
          idle: "ส่งเข้าคิวจ่ายเงิน",
          pending: "กำลังเข้าคิว…",
        },
      },
      recentConsents: {
        title: "การยินยอมล่าสุด",
        description: "ตรวจสอบการอนุมัติของผู้ป่วยและเรียกส่งออกด้วยตนเอง",
        headers: {
          patient: "ผู้ป่วย",
          campaign: "แคมเปญ",
          status: "สถานะ",
          updated: "อัปเดตล่าสุด",
          export: "ส่งออก",
        },
        statusActive: "ใช้งานอยู่",
        statusRevoked: "ถูกเพิกถอน",
        patientUnknown: "ไม่ระบุ",
        emailUnknown: "ไม่มีอีเมล",
        exportButtons: {
          idle: "ขอส่งออกข้อมูล",
          pending: "กำลังขอ…",
        },
      },
      audit: {
        title: "ประวัติการตรวจสอบ",
        description: "เหตุการณ์ในมาร์เก็ตเพลสล่าสุด",
        realtime: "เรียลไทม์",
        empty: "ยังไม่มีกิจกรรมการตรวจสอบ",
        actorSystem: "ระบบ",
        viewFullLog: "ดูบันทึกทั้งหมด",
      },
      exportJobs: {
        title: "รายการส่งออกข้อมูล",
        description: "การส่งออกแคมเปญที่อยู่ในคิวหรือกำลังประมวลผล",
        empty: "ไม่พบงานส่งออก",
        requestedByTemplate: "ร้องขอโดย {name}",
        created: "สร้างเมื่อ",
        completed: "เสร็จสิ้น",
        notAvailable: "—",
        statuses: {
          pending: "รอดำเนินการ",
          processing: "กำลังประมวลผล",
          completed: "เสร็จสิ้น",
          failed: "ล้มเหลว",
        },
        errors: {
          export_section_required: "ต้องเลือกอย่างน้อยหนึ่งส่วนสำหรับการส่งออก",
          consent_required: "ต้องได้รับความยินยอมจากผู้ป่วยก่อนส่งออกข้อมูลแคมเปญ",
          unexpected_error: "เกิดข้อผิดพลาดที่ไม่คาดคิด",
        },
      },
      paymentBatches: {
        title: "รอบการจ่ายเงิน",
        description: "รายการส่งจ่ายเงินล่าสุด",
        empty: "ยังไม่มีการสร้างรอบการจ่ายเงิน",
        batchLabelTemplate: "รอบที่ {id}",
        itemCountTemplate: "{count} รายการ",
        submitted: "ส่งแล้ว",
        notes: "หมายเหตุ",
        noNotes: "—",
        statuses: {
          pending: "รอดำเนินการ",
          processing: "กำลังประมวลผล",
          completed: "เสร็จสิ้น",
          failed: "ล้มเหลว",
        },
      },
      toasts: {
        statusUpdated: "อัปเดตสถานะแคมเปญเรียบร้อยแล้ว",
        statusUpdateFailed: "ไม่สามารถอัปเดตสถานะได้",
        payoutQueued: "ส่งเข้าคิวจ่ายเงินเรียบร้อยแล้ว",
        payoutQueueFailed: "ไม่สามารถส่งเข้าคิวจ่ายเงินได้",
        exportRequested: "ส่งคำขอส่งออกข้อมูลเรียบร้อยแล้ว",
        exportRequestFailed: "ไม่สามารถขอส่งออกข้อมูลได้",
      },
      apiErrors: {
        forbidden: "ถูกปฏิเสธ",
        missingIntent: "ไม่มีอินเทนต์",
        campaignReferenceMissing: "ไม่มีการอ้างอิงแคมเปญ",
        invalidCampaignStatus: "สถานะของแคมเปญไม่ถูกต้อง",
        campaignNotFound: "ไม่พบแคมเปญ",
        statusRequired: "ต้องระบุสถานะ",
        patientReferenceMissing: "ไม่มีการอ้างอิงผู้ป่วย",
        patientConsentRequired: "ผู้ป่วยไม่มีการยินยอมที่ใช้งานอยู่สำหรับแคมเปญนี้",
        noPendingRewards: "ไม่มีรางวัลที่รอดำเนินการสำหรับแคมเปญนี้",
        unsupportedIntent: "ไม่รองรับอินเทนต์ของผู้ดูแลระบบ",
        internalServerError: "ข้อผิดพลาดภายในเซิร์ฟเวอร์",
      },
    },
    auditLog: {
      metaTitle: "บันทึกการตรวจสอบ",
      breadcrumb: "บันทึกการตรวจสอบ",
      title: "บันทึกการตรวจสอบ",
      description:
        "บันทึกการตรวจสอบแบบครบถ้วนสำหรับการปฏิบัติตามข้อกำหนดและการเฝ้าระวังความปลอดภัย",
      stats: {
        totalEntries: "รายการทั้งหมด",
        last24Hours: "24 ชั่วโมงที่ผ่านมา",
        uniqueActors: "ผู้กระทำที่ไม่ซ้ำ",
        uniquePatients: "ผู้ป่วยที่ไม่ซ้ำ",
      },
      export: {
        title: "ส่งออก",
        fields: {
          format: "รูปแบบ",
          actor: "ผู้กระทำ",
          action: "การกระทำ",
          resourceType: "ประเภททรัพยากร",
          startDate: "วันที่เริ่มต้น",
          endDate: "วันที่สิ้นสุด",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "ดาวน์โหลดการส่งออก",
      },
      common: {
        allActors: "ผู้กระทำทั้งหมด",
        allActions: "การกระทำทั้งหมด",
        allResourceTypes: "ทุกประเภท",
      },
      filters: {
        title: "ตัวกรอง",
        actor: "ผู้กระทำ",
        action: "การกระทำ",
        resourceType: "ประเภททรัพยากร",
        patientId: "รหัสผู้ป่วย",
        patientIdPlaceholder: "กรอกรหัสผู้ป่วย",
        clear: "ล้างตัวกรอง",
      },
      entries: {
        titleTemplate: "รายการตรวจสอบ ({total} รายการ)",
        empty: "ไม่มีรายการที่ตรงกับตัวกรองของคุณ",
        actorSystem: "ระบบ",
        patientTemplate: "ผู้ป่วย: {name} ({email})",
        resourceTemplate: "ทรัพยากร: {resourceId}",
        headers: {
          action: "การดำเนินการ",
          actor: "ผู้ดำเนินการ",
          patient: "ผู้ป่วย",
          resource: "ทรัพยากร",
          date: "วันที่",
        },
      },
      relativeFallback: "เมื่อไม่นานมานี้",
    },
    caregivers: {
      pageTitle: "ผู้ดูแล",
      activeRecordsTemplate: {
        singular: "ผู้ดูแล 1 คน",
        pluralTemplate: "ผู้ดูแล {count} คน",
      },
      toasts: {
        deleted: "ลบผู้ดูแลแล้ว",
        deleteFailed: "ไม่สามารถลบผู้ดูแลได้",
      },
      apiErrors: {
        "email-already-exists": "มีผู้ใช้ที่ใช้อีเมลนี้อยู่แล้ว",
        "email-already-in-use": "ผู้ใช้รายอื่นใช้อีเมลนี้อยู่แล้ว",
        "invalid-role": "กรุณาเลือกบทบาทผู้ดูแลที่ถูกต้อง",
        "caregiver-delete-failed": "ลบผู้ดูแลไม่สำเร็จ กรุณาลองอีกครั้งหรือติดต่อฝ่ายสนับสนุน",
        "caregiver-load-failed": "ไม่สามารถโหลดข้อมูลผู้ดูแลได้ กรุณาลองอีกครั้ง",
        "caregiver-not-found": "ไม่พบผู้ดูแล",
        "patient-email-required": "กรุณาระบุอีเมลผู้ป่วย",
        "patient-not-found": "ไม่พบผู้ป่วย",
        "patient-email-not-patient": "อีเมลนี้เป็นของบัญชีที่ไม่ใช่ผู้ป่วย",
        "connection-already-exists": "ผู้ดูแลรายนี้เชื่อมต่อกับผู้ป่วยรายนี้อยู่แล้ว",
        "connection-load-failed": "ไม่สามารถโหลดการเชื่อมต่อผู้ป่วยได้",
        "connection-not-found": "ไม่พบการเชื่อมต่อผู้ป่วย",
      },
      detail: {
        joinedTemplate: "เข้าร่วมเมื่อ {relative}",
        lastUpdatedTemplate: "อัปเดตล่าสุดเมื่อ {relative}",
        roleLabel: "บทบาท",
        statusLabel: "สถานะ",
        statusActive: "ใช้งาน",
        statusBanned: "ถูกระงับ",
        patientsDescription: "จัดการผู้ป่วยที่ผู้ดูแลรายนี้สามารถเข้าถึงได้",
        patientsEmpty: "ยังไม่มีผู้ป่วยที่เชื่อมต่อ",
        deleteAccount: "ลบบัญชีผู้ดูแล",
      },
      create: {
        title: "ผู้ดูแลใหม่",
        description: "สร้างบัญชีผู้ดูแลใหม่",
        addCaregiver: "เพิ่มผู้ดูแล",
        fullName: "ชื่อ-นามสกุล",
        email: "อีเมล",
        role: "บทบาท",
        create: "สร้างผู้ดูแล",
        creating: "กำลังสร้างผู้ดูแล…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "เลือกบทบาท",
        },
        toasts: {
          added: "เพิ่มผู้ดูแลแล้ว",
          saveFailed: "ไม่สามารถบันทึกข้อมูลผู้ดูแลได้",
        },
      },
      edit: {
        trigger: "แก้ไขโปรไฟล์",
        title: "แก้ไขผู้ดูแล",
        description: "อัปเดตข้อมูลผู้ดูแล การเปลี่ยนแปลงจะมีผลกับผู้ป่วยที่เชื่อมต่อทั้งหมด",
        save: "บันทึกการเปลี่ยนแปลง",
        saving: "กำลังบันทึก…",
        toasts: {
          updated: "อัปเดตผู้ดูแลแล้ว",
          updateFailed: "ไม่สามารถอัปเดตผู้ดูแลได้",
        },
      },
      table: {
        emptyMessage: "ยังไม่มีผู้ดูแล",
        notAvailable: "—",
        search: {
          placeholder: "ค้นหาด้วยชื่อหรืออีเมล",
          ariaLabel: "ค้นหาผู้ดูแล",
          clearFilterAriaLabel: "ล้างตัวกรอง",
        },
        columns: {
          caregiver: "ผู้ดูแล",
          patients: "ผู้ป่วย",
          createdAt: "สร้างเมื่อ",
        },
        patients: {
          activeTemplate: "ใช้งาน: {count}",
          pendingTemplate: "รอดำเนินการ: {count}",
        },
        actions: {
          open: "เปิด",
          remove: "ลบ",
        },
        membershipDialog: {
          title: "เพิกถอนสมาชิกแบบมืออาชีพหรือไม่?",
          description:
            "ผู้ดูแลรายนี้จะสูญเสียสิทธิ์เข้าถึงเครื่องมือสำหรับสมาชิกมืออาชีพเท่านั้น ข้อมูลผู้ป่วยที่มีอยู่จะไม่เปลี่ยนแปลง",
          confirm: "เพิกถอนสมาชิก",
        },
        deleteDialog: {
          title: "ลบบัญชีผู้ดูแล?",
          description:
            "การดำเนินการนี้จะลบผู้ดูแลและการเชื่อมต่อกับผู้ป่วยทั้งหมด ไม่สามารถย้อนกลับได้",
          cancel: "ยกเลิก",
          confirm: "ลบ",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "ผู้ป่วย",
            relationship: "ความสัมพันธ์",
            permissions: "สิทธิ์การเข้าถึง",
            status: "สถานะ",
            invited: "เชิญเมื่อ",
            actions: "การดำเนินการ",
          },
        },
        removeDialog: {
          title: "ลบการเชื่อมต่อผู้ป่วย?",
          description: "ผู้ดูแลจะสูญเสียสิทธิ์การเข้าถึงผู้ป่วยรายนี้ทันที",
        },
        toasts: {
          removed: "ลบการเชื่อมต่อผู้ป่วยแล้ว",
          removeFailed: "ไม่สามารถลบการเชื่อมต่อได้",
        },
        add: {
          trigger: "เพิ่มผู้ป่วย",
          title: "เชื่อมต่อผู้ป่วย",
          description: "ให้สิทธิ์ผู้ดูแลรายนี้เข้าถึงพื้นที่ทำงานของผู้ป่วย",
          fields: {
            relationship: "ความสัมพันธ์ (ไม่บังคับ)",
            permissions: "สิทธิ์การเข้าถึง",
            status: "สถานะ",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "เช่น ผู้ดูแลหลัก",
            accessLevel: "เลือกระดับ",
            status: "เลือกสถานะ",
          },
          accessLevels: {
            view: "ดูอย่างเดียว",
            edit: "จัดการได้",
          },
          statuses: {
            pending: "รอดำเนินการ",
            accepted: "ยอมรับแล้ว",
            revoked: "ถูกเพิกถอน",
          },
          actions: {
            connect: "เชื่อมต่อผู้ป่วย",
            connecting: "กำลังเชื่อมต่อ…",
          },
          toasts: {
            added: "เชื่อมต่อผู้ป่วยแล้ว",
            addFailed: "ไม่สามารถเชื่อมต่อผู้ป่วยได้",
          },
        },
        edit: {
          title: "แก้ไขสิทธิ์การเข้าถึง",
          descriptionTemplate: "ปรับสิทธิ์หรือสถานะสำหรับ {name}",
          fields: {
            relationship: "ความสัมพันธ์ (ไม่บังคับ)",
            permissions: "สิทธิ์การเข้าถึง",
            status: "สถานะ",
          },
          placeholders: {
            relationship: "เช่น ผู้ดูแลหลัก",
            accessLevel: "เลือกระดับ",
            status: "เลือกสถานะ",
          },
          accessLevels: {
            view: "ดูอย่างเดียว",
            edit: "จัดการได้",
          },
          statuses: {
            pending: "รอดำเนินการ",
            accepted: "ยอมรับแล้ว",
            revoked: "ถูกเพิกถอน",
          },
          actions: {
            save: "บันทึก",
            saving: "กำลังบันทึก…",
          },
          toasts: {
            updated: "อัปเดตการเชื่อมต่อแล้ว",
            updateFailed: "ไม่สามารถอัปเดตการเชื่อมต่อได้",
          },
        },
      },
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "พื้นที่ทำงานทีมผู้ดูแล",
      subtitle: {
        caughtUp: "คุณตามทันทุกอย่างแล้ว",
        trackingTemplate: "กำลังติดตามผู้ป่วยที่ต้องการความช่วยเหลือ {count} คน",
      },
      welcomeTemplate: "ยินดีต้อนรับกลับ, {name}",
      welcomeFallbackName: "ทีมผู้ดูแล",
      severities: {
        critical: "วิกฤต",
        high: "ความสำคัญสูง",
        medium: "ความสำคัญปานกลาง",
        low: "ความสำคัญต่ำ",
      },
      sla: {
        overdue: "SLA เกินกำหนด",
        due: "SLA ครบกำหนดใน {time}",
        remaining: "เหลือเวลา {time}",
      },
      stats: {
        patientsInView: {
          label: "ผู้ป่วยที่แสดง",
          help: "ตรงตามตัวกรอง",
        },
        highPriority: {
          label: "ความสำคัญสูง",
          help: "การแจ้งเตือนระดับสูงหรือวิกฤต",
        },
        unreadMessages: {
          label: "ข้อความที่ยังไม่อ่าน",
          help: "เธรดที่รอการตอบกลับ",
        },
        pendingInvites: {
          label: "คำเชิญที่รอดำเนินการ",
          help: "การเปลี่ยนสิทธิ์ที่ต้องติดตาม",
        },
      },
      controls: {
        title: "ควบคุมคิว",
        description: "ปรับตัวกรอง ค้นหาผู้ป่วย และรีเฟรชมุมมองของคุณ",
        searchPlaceholder: "ค้นหาผู้ป่วย",
        searchAriaLabel: "ค้นหาผู้ป่วย",
        searchButton: "ค้นหา",
        sortAriaLabel: "จัดเรียงคิว",
        sortPlaceholder: "จัดเรียงคิว",
        sortOptions: {
          attention: "ลำดับเริ่มต้น",
          severity: "ความรุนแรงสูงสุด",
          unread: "ยังไม่อ่านมากที่สุด",
          name: "ชื่อ A–Z",
        },
        refresh: "รีเฟรชคิว",
        refreshing: "กำลังรีเฟรช…",
        configureAlerts: "ตั้งค่าการแจ้งเตือน",
      },
      filters: {
        labels: {
          all: "ทั้งหมด",
          unread: "ยังไม่อ่าน",
          high: "ความสำคัญสูง",
          "pending-invite": "คำเชิญที่รอดำเนินการ",
        },
        descriptions: {
          all: "ผู้ป่วยทั้งหมดที่มีสัญญาณต้องการความช่วยเหลือ",
          unread: "ผู้ป่วยที่มีข้อความสนับสนุนที่ยังไม่อ่าน",
          high: "แสดงเฉพาะการแจ้งเตือนระดับสูง/วิกฤต",
          "pending-invite": "คำเชิญที่ยังไม่ถูกรับ หรือการเปลี่ยนสิทธิ์ที่ต้องติดตาม",
        },
      },
      empty: {
        title: "ไม่มีผู้ป่วยที่ต้องการความช่วยเหลือ",
        description: "เมื่อมีข้อความ งาน หรือเอกสารใหม่เข้ามา ระบบจะแสดงที่นี่โดยอัตโนมัติ",
      },
      pagination: {
        template: "หน้า {page} จาก {totalPages} · {total} {unit}",
        unitSingular: "คน",
        unitPlural: "คน",
        previous: "ก่อนหน้า",
        next: "ถัดไป",
      },
      patientCard: {
        needsAttention: "ต้องการความช่วยเหลือ",
        counts: {
          messages: "ข้อความ",
          tasks: "งาน",
          documents: "เอกสาร",
        },
        openWorkspace: "เปิดพื้นที่ทำงาน",
        openWorkspaceAria: "เปิดพื้นที่ทำงานของ {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "ข้อความที่ยังไม่อ่าน",
          singular: "มี 1 ข้อความที่ยังไม่อ่าน",
          pluralTemplate: "มี {count} ข้อความที่ยังไม่อ่าน",
        },
        overdue_todo: {
          label: "งานเกินกำหนด",
          singular: "มี 1 งานเกินกำหนด",
          pluralTemplate: "มี {count} งานเกินกำหนด",
        },
        due_soon_todo: {
          label: "งานใกล้ครบกำหนด",
          singular: "มี 1 งานใกล้ครบกำหนด",
          pluralTemplate: "มี {count} งานใกล้ครบกำหนด",
        },
        new_document: {
          label: "เอกสารใหม่",
          singular: "มี 1 เอกสารใหม่",
          pluralTemplate: "มี {count} เอกสารใหม่",
        },
        manual_review: {
          label: "ตรวจสอบด้วยตนเอง",
        },
        pending_invite: {
          label: "คำเชิญที่รอดำเนินการ",
        },
        guideline_alert: {
          label: "การแจ้งเตือนการตีความแนวทาง",
        },
        compliance_audit: {
          label: "การตรวจสอบการปฏิบัติตาม",
        },
      },
      attentionReasons: {
        unread_message: "ข้อความที่ยังไม่อ่าน",
        overdue_todo: "งานเกินกำหนด",
        due_soon_todo: "งานใกล้ครบกำหนด",
        new_document: "เอกสารใหม่",
        manual_review: "ตรวจสอบด้วยตนเอง",
        pending_invite: "คำเชิญที่รอดำเนินการ",
        guideline_alert: "การแจ้งเตือนการตีความแนวทาง",
        compliance_audit: "การตรวจสอบการปฏิบัติตาม",
      },
      attentionReasonDescriptions: {
        unread_message: "ผู้ป่วยหรือผู้ดูแลส่งข้อความใหม่ที่ยังไม่ได้ตรวจรับ",
        overdue_todo: "งานสนับสนุนที่มอบหมายให้ผู้ป่วยรายนี้เลยกำหนดแล้ว",
        due_soon_todo: "งานกำลังจะถึงกำหนดภายใน 48 ชั่วโมง",
        new_document: "เอกสารที่อัปโหลดล่าสุดต้องได้รับการตรวจทานหรืออนุมัติการดึงข้อมูล",
        manual_review: "ผู้ดูแลระบบหรือกระบวนการอัตโนมัติทำเครื่องหมายให้ตรวจทานด้วยตนเอง",
        pending_invite: "คำเชิญยังไม่ได้รับการยอมรับและใกล้หมดอายุ",
        guideline_alert: "ผลจากแนวทางหรือความเห็นที่สองต้องได้รับการดูแล",
        compliance_audit: "ฝ่ายกำกับดูแลหรือความปลอดภัยพบกิจกรรมผิดปกติที่ต้องตรวจสอบ",
      },
    },
    layout: {
      metaTitle: "พื้นที่ทำงานผู้ป่วย",
      backToPatients: "กลับไปหน้าผู้ป่วย",
      overviewDescription: "ภาพรวมและพื้นที่ทำงานร่วมกันสำหรับผู้ป่วยรายนี้",
      fallbackPatientName: "ผู้ป่วย",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "ชื่อที่ต้องการ",
      preferredNameFallback: "ยังไม่ได้ตั้งค่า",
      signedInAsLabel: "เข้าสู่ระบบในนาม",
      signedInAsFallback: "ทีมผู้ดูแล",
      primaryDiagnosisLabel: "การวินิจฉัยหลัก",
      primaryDiagnosisFallback: "ไม่ได้บันทึก",
      contextPrompt: "ต้องการข้อมูลเพิ่มเติมหรือไม่?",
      manageSupportTeam: "จัดการทีมผู้ดูแล",
      categories: {
        overview: "ภาพรวม",
        care: "การประสานงานการดูแล",
        clinical: "การวิเคราะห์ทางคลินิก",
        aiTools: "อัจฉริยะ AI",
        settings: "การตั้งค่า",
        navigation: "เมนูพื้นที่ทำงาน",
        patientWorkspace: "พื้นที่ทำงานของผู้ป่วย",
      },
      shortcuts: {
        title: "คีย์ลัดพื้นที่ทำงาน",
        description: "ไปยังแท็บและเครื่องมือที่ใช้บ่อยได้อย่างรวดเร็ว",
      },
      tabs: {
        summary: "สรุป",
        documents: "เอกสาร",
        messages: "ข้อความ",
        tasks: "งาน",
        access: "การเข้าถึง",
        "research-contribution": "การสนับสนุน R&D",
        guidelines: "การตีความแนวทาง",
        trials: "การทดลองทางคลินิก",
        biomarkers: "ตัวชี้วัดทางชีวภาพ",
        timeline: "ไทม์ไลน์",
        assistant: "ผู้ช่วย AI",
        "self-reports": "รายงานตนเอง",
        "deep-search": "การค้นหาลึก",
        "second-opinion": "ความเห็นที่สอง",
        "molecular-tumor-board": "การแปลผลพยาธิวิทยาโมเลกุล",
      },
    },
    molecularTumorBoard: {
      cardTitle: "การแปลผลพยาธิวิทยาโมเลกุล",
      cardDescription: "ตรวจสอบการแปลผลพยาธิวิทยาโมเลกุลของผู้ป่วย",
      viewOnlyTitle: "การเข้าถึงแบบดูได้อย่างเดียว",
      viewOnlyDescription:
        "คุณมีสิทธิ์เข้าถึงแบบอ่านอย่างเดียวสำหรับการแปลผลพยาธิวิทยาโมเลกุลของผู้ป่วยรายนี้ คุณไม่สามารถสร้างหรือรีเฟรชรายงานได้",
      sourcesTitle: "รายงานที่จำเป็น",
      sourcesDescription:
        "รายงานเหล่านี้ต้องพร้อมใช้งาน (และถูกสกัดข้อมูลแล้ว) ก่อนที่จะสามารถสร้างการแปลผลได้",
      historyTitle: "ประวัติ",
      historyDescription: "การแปลผลพยาธิวิทยาโมเลกุลก่อนหน้านี้",
      empty: "ยังไม่มีการแปลผลพยาธิวิทยาโมเลกุล",
      reportTitle: "รายงาน",
      reportDescription:
        "ดูสถานะและการแปลผลที่สร้างขึ้นจากการวิเคราะห์พยาธิวิทยาโมเลกุลล่าสุด",
    },
    assistant: {
      bannerTitle: "บทสนทนาผู้ช่วย AI (สำหรับอ่านเท่านั้น)",
      bannerDescription:
        "คุณกำลังดูประวัติบทสนทนาของผู้ป่วย ทีมผู้ดูแลไม่สามารถส่งข้อความแทนผู้ป่วยได้",
      cardTitle: "ผู้ช่วย AI",
      cardDescription: "ดูบทสนทนาของผู้ป่วยกับผู้ช่วย AI",
      empty: "ผู้ป่วยยังไม่ได้เริ่มบทสนทนากับผู้ช่วย",
      sidebarTitle: "บทสนทนา",
      threadFallbackTitle: "บทสนทนาไม่มีชื่อ",
      startedTemplate: "เริ่มเมื่อ {distance} ที่แล้ว",
      selectThread: "เลือกบทสนทนาเพื่อดูข้อความ",
      noMessages: "ยังไม่มีข้อความในบทสนทนานี้",
      readOnlyNote: "มุมมองสำหรับอ่านเท่านั้น ทีมผู้ดูแลไม่สามารถส่งข้อความในห้องแชทนี้ได้",
    },
    messages: {
      noThreadTitle: "ห้องแชท",
      noThreadDescription:
        "ยังไม่มีห้องแชทกับผู้ป่วยรายนี้ ระบบจะสร้างเมื่อคุณเริ่มส่งข้อความแรก",
      conversationTitleTemplate: "สนทนากับ {name}",
      unreadBadgeTemplate: "{count} ข้อความที่ยังไม่อ่าน",
      emptyState: "ยังไม่มีข้อความ เริ่มบทสนทนาได้ที่ด้านล่าง",
      senderLabels: {
        patient: "ผู้ป่วย",
        you: "คุณ",
      },
      statusLabels: {
        read: "อ่านแล้ว",
        sent: "ส่งแล้ว",
        sending: "กำลังส่ง",
        delivered: "ส่งถึงแล้ว",
      },
      errors: {
        "patient-id-required": "ต้องระบุรหัสผู้ป่วย",
        "invalid-request": "คำขอไม่ถูกต้อง",
        "content-required": "ข้อความต้องไม่ว่างเปล่า",
        "send-failed": "ส่งข้อความไม่สำเร็จ",
        "invalid-action": "การดำเนินการไม่ถูกต้อง",
        "manage-required": "สิทธิ์ไม่เพียงพอ ต้องมีสิทธิ์จัดการ",
      },
      selectThreadPrompt: "เลือกบทสนทนาเพื่อดูข้อความ",
      quickRepliesLabel: "ข้อความตอบกลับด่วน:",
      quickRepliesPlaceholder: "เลือกรูปแบบข้อความ",
      textareaPlaceholder: "พิมพ์ข้อความของคุณ…",
      send: "ส่งข้อความ",
      sending: "กำลังส่ง…",
      cannedResponses: {
        followUp: {
          label: "สอบถามเพิ่มเติม",
          content:
            "สวัสดีครับ/ค่ะ ต้องการสอบถามข้อมูลเพิ่มเติมเกี่ยวกับเรื่องนี้ สะดวกให้ข้อมูลเพิ่มไหมครับ/คะ?",
        },
        documentsReviewed: {
          label: "ตรวจเอกสารเรียบร้อย",
          content:
            "ตรวจสอบเอกสารเรียบร้อยแล้ว ทุกอย่างดูปกติดี หากมีคำถามเพิ่มเติมสอบถามได้เลยนะครับ/คะ",
        },
        appointmentReminder: {
          label: "เตือนนัดหมาย",
          content:
            "ขออนุญาตแจ้งเตือนนัดหมายที่กำลังจะถึงนี้ รบกวนช่วยยืนยันการเข้าร่วมด้วยนะครับ/คะ",
        },
        thankYou: {
          label: "ขอบคุณ",
          content: "ขอบคุณมากสำหรับข้อมูล จะรีบตรวจสอบและติดต่อกลับโดยเร็วนะครับ/คะ",
        },
      },
      formatRelativeFallbacks: {
        unknown: "ไม่ทราบ",
        recently: "เมื่อสักครู่นี้",
      },
      threadStartedTemplate: "เริ่มเมื่อ {distance} ที่แล้ว",
      noConversationSelected: "เลือกบทสนทนาเพื่อดูข้อความ",
      statusAriaTemplate: "ข้อความ {status}",
    },
    guidelines: {
      generatedTemplate: "สร้างเมื่อ {time}",
      unknownTime: "ไม่ทราบ",
      viewOnlyTitle: "สิทธิ์ดูอย่างเดียว",
      viewOnlyDescription:
        "คุณมีสิทธิ์ดูแนวทางของผู้ป่วยรายนี้เท่านั้น ไม่สามารถเริ่มการวิเคราะห์ใหม่หรือเลือกแนวทางได้",
      cardTitle: "การวิเคราะห์แนวทาง NCCN",
      cardDescription: "ดูการวิเคราะห์แนวทางของผู้ป่วยตามแนวทางเวชปฏิบัติของ NCCN",
      languageToggle: {
        legend: "ภาษาที่แสดง",
        modes: {
          patient: "ภาษาของผู้ป่วย",
          my: "ภาษาของฉัน",
        },
        translating: "กำลังแปล…",
        errors: {
          translationFailed: "ไม่สามารถแปลรายงานได้ โปรดลองอีกครั้ง",
        },
      },
      noReport: "ไม่มีข้อมูลรายงานแบบสรุปครบถ้วน",
      caregiverReport: {
        summaryTitle: "สรุปการสนับสนุนผู้ดูแล",
        readinessTemplate: "ความพร้อม {score}%",
        tumorGuidelineTitle: "การวิเคราะห์แนวทางเนื้องอกของ NCCN",
        tumorGuidelineDescription:
          "ทบทวนการวินิจฉัย ระยะโรค ตัวบ่งชี้ชีวภาพ แนวทางการรักษา และไทม์ไลน์ เพื่อให้การสนับสนุนจากผู้ดูแลสอดคล้องกับแผนมะเร็งวิทยา",
        clarifyTitle: "ชี้แจงให้ชัดเจนก่อนการดูแลจะยากขึ้น",
        clarifyWithCareTeam: "ชี้แจงกับทีมดูแล",
        watchlistTitle: "รายการเฝ้าระวังและการยกระดับการดูแล",
        watchNow: "เฝ้าระวังทันที",
        trackOverTime: "ติดตามต่อเนื่อง",
        longerTermConcern: "ประเด็นที่ต้องติดตามระยะยาว",
        watchlistEmpty:
          "ยังไม่มีรายการเฝ้าระวังเฉพาะ โปรดทบทวนแผนการดูแลกับทีมมะเร็งวิทยาก่อนสรุปว่าไม่จำเป็นต้องติดตามอาการ",
        careCadenceTitle: "จังหวะการดูแลและไทม์ไลน์การรักษา",
        cadenceEmpty:
          "ยังไม่มีจังหวะการดูแล โปรดถามทีมดูแลว่าควรติดตามอะไรบ้างก่อนการนัดหมาย หลังการรักษา และเมื่ออาการเปลี่ยนแปลง",
        coordinationTitle: "แผนการเตรียมตัวและประสานงาน",
        coordinationEmpty:
          "ยังไม่มีขั้นตอนการเตรียมตัว โปรดถามทีมมะเร็งวิทยาว่าต้องจัดเตรียมอะไรบ้างก่อนการนัดหมายหรือการรักษาครั้งถัดไป",
        tasks: "งานที่ต้องทำ",
        cautions: "ข้อควรระวัง",
        whyItMatters: "เหตุผลที่สำคัญ",
        preparationSteps: "ขั้นตอนการเตรียมตัว",
        questionsTitle: "คำถามสำหรับทีมดูแล",
        supportTitle: "การสนับสนุนผู้ดูแล",
        nutritionTitle: "โภชนาการและความสบาย",
        supportActions: "การสนับสนุนที่ทำได้",
        stressTitle: "ความเครียดและการสนับสนุนสำรอง",
      },
      toasts: {
        analysisStarted: "เริ่มการวิเคราะห์แนวทางแล้ว",
      },
      emptyState: {
        noGuidelineSelected: "ยังไม่ได้เลือกแนวทาง",
        selectGuidelineButton: "เลือกแนวทาง",
        noAnalysisYet: "ยังไม่มีการวิเคราะห์สำหรับแนวทางนี้",
        runAnalysisButton: "เรียกใช้การวิเคราะห์",
      },
      selectorDialog: {
        title: "เลือกแนวทาง",
        description: "เลือกแนวทางเพื่อเรียกใช้การวิเคราะห์",
      },
    },
    timeline: {
      cardTitle: "ไทม์ไลน์สุขภาพของผู้ป่วย",
      cardDescription: "ดูเหตุการณ์และหมุดหมายสุขภาพตามช่วงเวลา",
      viewOnly: {
        title: "สิทธิ์ดูอย่างเดียว",
        description: "คุณมีสิทธิ์ดูไทม์ไลน์เท่านั้น ไม่สามารถเพิ่มหรือแก้ไขเหตุการณ์ได้",
      },
      filters: {
        eventTypeLabel: "ประเภทเหตุการณ์",
        viewLabel: "มุมมอง",
      },
      empty: "ไม่พบเหตุการณ์ในไทม์ไลน์ของผู้ป่วยรายนี้",
      mockEvents: {
        initialConsultation: {
          title: "การปรึกษาเบื้องต้น",
          description: "การพบกันครั้งแรกเพื่อพูดคุยเรื่องอาการและประวัติทางการแพทย์",
        },
        bloodWorkResults: {
          title: "ผลตรวจเลือด",
          description: "ตรวจความสมบูรณ์ของเม็ดเลือดและแผงเมตาบอลิซึมเรียบร้อย",
        },
        mriScan: {
          title: "การตรวจ MRI",
          description: "ทำ MRI เพื่อประเมินความเสียหายของข้อ",
        },
        treatmentPlanStarted: {
          title: "เริ่มแผนการรักษา",
          description: "เริ่มกายภาพบำบัดและแผนการใช้ยา",
        },
        progressReview: {
          title: "ทบทวนความคืบหน้า",
          description: "ตรวจติดตามรายเดือนเพื่อประเมินความคืบหน้าการรักษา",
        },
        biomarkerUpdate: {
          title: "อัปเดตไบโอมาร์กเกอร์",
          description: "ตัวบ่งชี้การอักเสบมีแนวโน้มดีขึ้น",
        },
        medicalDocumentUpload: {
          title: "อัปโหลดเอกสารทางการแพทย์",
          description: "อัปโหลดรายงานการส่งต่อจากผู้เชี่ยวชาญแล้ว",
        },
        medicationInteractionAlert: {
          title: "แจ้งเตือน: ปฏิกิริยาระหว่างยา",
          description: "ตรวจพบปฏิกิริยาที่อาจเกิดขึ้นระหว่างยาที่ใช้อยู่",
        },
        followUpAppointment: {
          title: "นัดติดตามผล",
          description: "ทบทวนรายไตรมาสกับแพทย์เวชปฏิบัติทั่วไป",
        },
        newPrescription: {
          title: "ใบสั่งยาใหม่",
          description: "อัปเดตใบสั่งยา",
        },
      },
    },
    biomarkers: {
      cardTitle: "ตัวชี้วัดทางชีวภาพของผู้ป่วย",
      cardDescription: "ติดตามและเฝ้าระวังผลแล็บและตัวชี้วัดทางชีวภาพของผู้ป่วยตามช่วงเวลา",
      viewOnlyTitle: "สิทธิ์ดูอย่างเดียว",
      viewOnlyDescription: "คุณมีสิทธิ์ดูตัวชี้วัดทางชีวภาพเท่านั้น ไม่สามารถเพิ่มค่าการวัดใหม่ได้",
      empty: "ไม่พบค่าการวัดตัวชี้วัดทางชีวภาพสำหรับผู้ป่วยรายนี้",
      recentReadings: "ค่าล่าสุด",
      trends: "แนวโน้ม",
      trendsPanel: {
        empty: "ยังไม่มีแนวโน้มไบโอมาร์คเกอร์",
        descriptionFallback: "ไม่มีคำอธิบาย",
      },
      metrics: {
        trackedSingular: "ตัวชี้วัดที่ติดตาม",
        trackedPlural: "ตัวชี้วัดที่ติดตาม",
        flaggedSingular: "ค่าที่ถูกทำเครื่องหมาย",
        flaggedPlural: "ค่าที่ถูกทำเครื่องหมาย",
      },
      table: {
        empty: "ไม่มีข้อมูลการวัด",
        headers: {
          biomarker: "ตัวชี้วัด",
          value: "ค่า",
          referenceRange: "ช่วงอ้างอิง",
          date: "วันที่",
          status: "สถานะ",
        },
        status: {
          outOfRange: "อยู่นอกช่วง",
          normal: "ปกติ",
        },
        referenceRangeNa: "N/A",
      },
    },
    selfReports: {
      addReport: {
        trigger: "เพิ่มรายงาน",
        title: "เพิ่มรายงานตนเอง",
        description: "บันทึกรายงานตนเองใหม่สำหรับผู้ป่วยรายนี้",
        fieldLabels: {
          category: "หมวดหมู่",
          categoryPlaceholder: "เลือกหมวดหมู่",
          symptom: "อาการ",
          symptomPlaceholder: "เช่น ปวดศีรษะเล็กน้อย",
          notes: "หมายเหตุ (ไม่บังคับ)",
          notesPlaceholder: "รายละเอียดเพิ่มเติม",
          severity: "ความรุนแรง",
          severityPlaceholder: "เลือกระดับความรุนแรง",
          recordedAt: "วันที่บันทึก",
        },
        actions: {
          cancel: "ยกเลิก",
          submit: "เพิ่มรายงาน",
          submitting: "กำลังเพิ่ม…",
        },
      },
      toasts: {
        success: "เพิ่มรายงานตนเองเรียบร้อยแล้ว",
        error: "เพิ่มรายงานตนเองไม่สำเร็จ",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "สิทธิ์ดูอย่างเดียว",
        description: "คุณมีสิทธิ์ดูการค้นหาลึกของผู้ป่วยรายนี้เท่านั้น ไม่สามารถเริ่มการค้นหาใหม่ได้",
      },
      cardTitle: "การค้นหาวรรณกรรมเชิงลึก",
      cardDescription: "ค้นหาวรรณกรรมทางการแพทย์เพื่อข้อมูลเชิงลึกเฉพาะผู้ป่วย",
      actions: {
        newSearch: "ค้นหาใหม่",
      },
      history: {
        title: "ประวัติการค้นหา",
      },
      newSearch: {
        heading: "เริ่มการค้นหาใหม่",
      },
      messages: {
        manageRequired: "ต้องมีสิทธิ์จัดการเพื่อเริ่มการค้นหาใหม่",
        empty: "ไม่พบการค้นหา เริ่มการค้นหาใหม่เพื่อเริ่มต้น",
        selectFromHistory: "เลือกการค้นหาจากประวัติเพื่อดูผลลัพธ์",
      },
      toasts: {
        started: "เริ่มการค้นหาลึกเรียบร้อยแล้ว",
        failed: "เริ่มการค้นหาไม่สำเร็จ",
        permission: "ต้องมีสิทธิ์จัดการเพื่อเริ่มการค้นหา",
      },
      errors: {
        "query-required": "ต้องระบุคำค้นหา",
        "start-failed": "เริ่มการค้นหาไม่สำเร็จ",
      },
      failed: {
        title: "การค้นหาล้มเหลว",
        description: "เกิดข้อผิดพลาดระหว่างค้นหา โปรดลองอีกครั้ง",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "ไม่มีบริบทของเอกสาร",
        permission: "เฉพาะผู้แก้ไขเท่านั้นที่ทำได้",
        "note-required": "หมายเหตุต้องไม่ว่างเปล่า",
        "note-failed": "เพิ่มหมายเหตุไม่สำเร็จ",
        "invalid-action": "การดำเนินการด่วนไม่ถูกต้อง",
        "status-failed": "อัปเดตสถานะเอกสารไม่สำเร็จ",
        "job-required": "ต้องระบุรหัสงาน",
        "extraction-failed": "อนุมัติการสกัดข้อมูลไม่สำเร็จ",
        "unsupported-action": "ไม่รองรับการดำเนินการนี้",
      },
      success: {
        "note-added": "เพิ่มหมายเหตุแล้ว",
        "status-ready": "ทำเครื่องหมายเอกสารว่า ‘พร้อม’ แล้ว",
        "status-flagged": "ทำเครื่องหมายเอกสารเพื่อ ‘ติดตาม’ แล้ว",
        "extraction-approved": "อนุมัติการสกัดข้อมูลด้วย AI แล้ว",
      },
    },
    documents: {
      title: "คลังเอกสาร",
      empty: "ไม่มีเอกสารที่พร้อมใช้งาน แนะนำให้ผู้ป่วยอัปโหลดเวชระเบียน",
      goToWorkspace: "ไปยังพื้นที่ทำงานเอกสารแบบเต็ม",
      untitled: "เอกสารไม่มีชื่อ",
      header: {
        uploadedTemplate: "อัปโหลดเมื่อ {relative} · {type}",
      },
      metadata: {
        title: "เมทาดาทา",
        type: "ประเภท",
        source: "แหล่งที่มา",
        priority: "ความสำคัญ",
        uploaded: "อัปโหลด",
        uncategorized: "ไม่จัดหมวดหมู่",
      },
      loading: "กำลังโหลดข้อมูลเชิงลึกของเอกสาร…",
      summary: {
        title: "สรุปโดย AI",
        pending: "กำลังรอสรุป",
        approve: "อนุมัติการสกัดข้อมูลด้วย AI",
        approving: "กำลังอนุมัติ…",
        helper: "ตรวจสอบและอนุมัติสรุปและไฮไลท์จาก AI ก่อนยืนยันผลลัพธ์",
        approved: "อนุมัติแล้ว",
        reviewedTemplate: "ตรวจสอบเมื่อ {relative} โดย {team}",
        reviewedByTeam: "ทีมผู้ดูแล",
      },
      processing: {
        title: "สถานะการประมวลผล",
        jobStatus: "สถานะงาน",
        stage: "ขั้นตอน",
        queuedAt: "เข้าคิว",
        completedAt: "เสร็จสิ้น",
        queued: "อยู่ในคิว",
        inProgress: "กำลังประมวลผล",
        lastError: "ข้อผิดพลาดล่าสุด: {error}",
      },
      notes: {
        title: "หมายเหตุภายใน",
        placeholder: "เพิ่มหมายเหตุภายใน…",
        save: "บันทึกหมายเหตุ",
        empty: "ยังไม่มีหมายเหตุ",
        authorTemplate: "ผู้เขียน: {author}",
        supportAuthor: "ทีมผู้ดูแล",
      },
      footer: {
        openDetails: "เปิดรายละเอียดทั้งหมด",
        markReady: "ทำเครื่องหมายว่าพร้อม",
        flagFollowUp: "ทำเครื่องหมายติดตาม",
        readOnly:
          "คุณสามารถดูเอกสารได้ แต่เฉพาะผู้แก้ไขเท่านั้นที่อนุมัติการสกัดข้อมูลหรืออัปเดตเมทาดาทาได้",
      },
      common: {
        notAvailable: "—",
      },
      mobileSummary: {
        text: "คลังเวชระเบียนที่ปลอดภัยของคุณ AI จะดึงข้อมูลสำคัญและสรุปเอกสารที่อัปโหลดโดยอัตโนมัติ",
        nextStep: "ตรวจสอบสรุปล่าสุด",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "สิทธิ์ดูอย่างเดียว",
        description:
          "คุณมีสิทธิ์ดูความเห็นที่สองของผู้ป่วยรายนี้เท่านั้น ไม่สามารถสร้างรายงานใหม่ได้",
      },
      cardTitle: "ความเห็นที่สองด้วย AI",
      cardDescription:
        "ดูรายงานความเห็นที่สองที่สร้างจาก AI โดยอ้างอิงการวิเคราะห์แนวทางของผู้ป่วย",
      languageToggle: {
        legend: "ภาษาที่แสดง",
        modes: {
          patient: "ภาษาของผู้ป่วย",
          my: "ภาษาของฉัน",
        },
        translating: "กำลังแปล…",
        errors: {
          translationFailed: "ไม่สามารถแปลรายงานได้ โปรดลองอีกครั้ง",
        },
      },
      toasts: {
        started: "เริ่มสร้างรายงานความเห็นที่สองแล้ว",
        alreadyLatest: "รายงานล่าสุดตรงกับข้อมูลปัจจุบันแล้ว",
        failed: "สร้างรายงานไม่สำเร็จ",
      },
      errors: {
        server_config: "การตั้งค่าเซิร์ฟเวอร์ผิดพลาด โปรดลองอีกครั้ง",
        unexpected_error: "เกิดข้อผิดพลาดที่ไม่คาดคิด",
        unknown_intent: "คำขอไม่ถูกต้อง",
        missing_guideline: "ต้องมีการวิเคราะห์แนวทางก่อน",
        missing_analysis_context: "ไม่มีบริบทการวิเคราะห์",
      },
      messages: {
        noAnalyses:
          "ไม่พบการวิเคราะห์แนวทาง โปรดทำการวิเคราะห์แนวทางก่อนขอความเห็นที่สอง",
        manageRequired: "ต้องมีสิทธิ์จัดการเพื่อสร้างรายงานใหม่",
      },
      form: {
        analysisLabel: "เลือกการวิเคราะห์แนวทาง",
        notAvailable: "N/A",
        questionLabel: "คำถาม (ไม่บังคับ)",
        questionPlaceholder: "ถามคำถามเฉพาะสำหรับความเห็นที่สอง…",
      },
      actions: {
        generate: "สร้างความเห็นที่สอง",
      },
      report: {
        title: "รายงานความเห็นที่สอง",
        subtitleTemplate: "อ้างอิงจากการวิเคราะห์ {guideline}",
        badge: "สร้างแล้ว",
      },
    },
    access: {
      permission: {
        title: "ระดับสิทธิ์ของคุณ",
        labels: {
          admin: "ผู้ดูแลระบบ",
          edit: "จัดการได้",
          view: "ดูอย่างเดียว",
          none: "ไม่มีสิทธิ์โดยตรง",
        },
        status: {
          fullAccess: "เข้าถึงได้ทั้งหมด",
          waiting: "รอการยอมรับคำเชิญ",
        },
        request: {
          title: "ต้องการจัดการเอกสารหรือ งาน?",
          description: "ขอสิทธิ์จัดการเพื่อให้ผู้ป่วยอนุมัติได้",
          buttons: {
            default: "ขอสิทธิ์จัดการ",
            requesting: "กำลังขอ…",
            sent: "ส่งคำขอแล้ว",
          },
          success: "ส่งคำขอแล้ว ผู้ป่วยจะได้รับการแจ้งเตือนเพื่อพิจารณา",
          errorFallback: "ส่งคำขอไม่สำเร็จ",
          errors: {
            "patient-id-required": "ต้องระบุรหัสผู้ป่วย",
            "only-caregiver": "เฉพาะสมาชิกทีมผู้ดูแลเท่านั้นที่ขอสิทธิ์จัดการได้",
            "relationship-not-found": "ไม่พบความสัมพันธ์ผู้ดูแล",
            "caregiver-not-active":
              "เฉพาะผู้ดูแลที่อยู่ในสถานะใช้งานเท่านั้นที่สามารถขอสิทธิ์การจัดการได้",
            "already-has-manage-access": "คุณมีสิทธิ์การจัดการอยู่แล้ว",
            "request-failed": "ส่งคำขอไม่สำเร็จ",
            "unsupported-action": "ไม่รองรับการดำเนินการนี้",
          },
        },
      },
      caregivers: {
        title: "การเข้าถึงของทีมผู้ดูแล",
        empty: "ขณะนี้ยังไม่มีสมาชิกทีมผู้ดูแลที่เชื่อมต่อกับผู้ป่วยรายนี้",
        pendingName: "สมาชิกทีมผู้ดูแลที่รอการตอบรับ",
        pendingEmail: "กำลังรอการตอบรับคำเชิญ",
        acceptedAtTemplate: "ยอมรับเมื่อ {relative}",
        invitedAtTemplate: "เชิญเมื่อ {relative}",
      },
      audit: {
        title: "กิจกรรมล่าสุด",
        timeframeLabel: "ช่วงเวลา",
        timeframePlaceholder: "ช่วงเวลา",
        filterLabel: "ตัวกรอง",
        filterPlaceholder: "กิจกรรมทั้งหมด",
        timeframes: {
          all: "ทั้งหมด",
          "24h": "24 ชั่วโมงล่าสุด",
          "7d": "7 วันล่าสุด",
          "30d": "30 วันล่าสุด",
        },
        filters: {
          all: "กิจกรรมทั้งหมด",
        },
        empty: {
          none: "ยังไม่มีกิจกรรมในพื้นที่ทำงาน",
          filtered: "ไม่มีกิจกรรมที่ตรงกับตัวกรอง",
        },
        actorFallback: "ระบบ",
        resourceIdLabel: "รหัสทรัพยากร: {id}",
        actions: {
          showMore: "แสดงเพิ่มเติม",
          showLess: "แสดงน้อยลง",
        },
        resourceTypes: {
          patient_workspace: "พื้นที่ทำงานผู้ป่วย",
          document: "เอกสาร",
          message: "ข้อความ",
          message_thread: "ห้องแชท",
          task: "งาน",
          caregiver_access: "การเข้าถึงของผู้ดูแล",
          audit_log: "บันทึกการตรวจสอบ",
          data_campaign: "แคมเปญข้อมูล",
          credits: "เครดิต",
        },
        roles: {
          admin: "ผู้ดูแลระบบ",
          patient: "ผู้ป่วย",
          supportTeam: "ผู้ดูแล",
          unknown: "ไม่ทราบ",
        },
      },
      relationshipStatus: {
        accepted: "ใช้งานอยู่",
        pending: "รอดำเนินการ",
        revoked: "เพิกถอนแล้ว",
        unknown: "ไม่ทราบ",
      },
      relativeFallback: "เมื่อสักครู่นี้",
    },
    summary: {
      overview: {
        label: "ภาพรวมผู้ป่วย",
        diagnosisLabel: "การวินิจฉัยหลัก: {diagnosis}",
        buttons: {
          documents: "เอกสาร",
          tasks: "งาน",
          messages: "ข้อความ",
        },
      },
      clinicalSummary: {
        title: "สรุปทางคลินิก",
        regenerate: "สร้างใหม่",
        regeneratingToast: "กำลังสร้างสรุปทางคลินิกใหม่…",
        generating: "กำลังสร้าง…",
        failed: "ไม่สามารถสร้างสรุปทางคลินิกได้",
        queueFailed: "ไม่สามารถเพิ่มงานสรุปทางคลินิกเข้าคิวได้",
        regenerateFailed: "ไม่สามารถสร้างสรุปทางคลินิกใหม่ได้",
        empty: "ยังไม่มีสรุปทางคลินิก",
        noSnapshot: "ไม่มีบริบทสแนปช็อตผู้ป่วย",
      },
      insights: {
        guideline: {
          title: "ข้อมูลเชิงลึกจากแนวทาง",
          empty: "ยังไม่มีการวิเคราะห์แนวทางสำหรับผู้ป่วยรายนี้",
          cta: "ดูแนวทาง",
        },
        secondOpinion: {
          title: "ความเห็นที่สอง",
          empty: "ยังไม่มีรายงานความเห็นที่สองสำหรับผู้ป่วยรายนี้",
          cta: "ตรวจสอบรายงาน",
        },
      },
      documents: {
        title: "เอกสารล่าสุด",
        empty: "ยังไม่มีเอกสารถูกอัปโหลด",
        metaTemplate: "{status} • {relative}",
        viewAll: "ดูเอกสารทั้งหมด",
      },
      tasks: {
        title: "งานที่เปิดอยู่",
        empty: "ไม่มีงานสนับสนุนที่เปิดอยู่",
        dueTemplate: "ครบกำหนด {relative}",
        noDueDate: "ไม่มีกำหนด",
        viewAll: "ตรวจสอบงานทั้งหมด",
        openMessages: "เปิดข้อความ",
      },
      messages: {
        title: "ข้อความ",
        unreadTemplate: "มี {count} ข้อความที่ยังไม่อ่านรอการตอบกลับ",
        unreadSuffixPlural: "",
        caughtUp: "ตามทันแล้ว — ไม่มีข้อความที่ยังไม่อ่าน",
        recentEmpty: "ยังไม่มีบทสนทนา เริ่มได้จากแท็บข้อความ",
        viewAll: "ดูข้อความทั้งหมด",
      },
      insightCard: {
        updatedTemplate: "อัปเดตเมื่อ {relative}",
        noActivity: "ไม่มีกิจกรรม",
      },
      relativeFallbacks: {
        unknown: "ไม่ทราบ",
        recently: "เมื่อสักครู่",
      },
    },
    trials: {
      viewOnlyTitle: "สิทธิ์ดูอย่างเดียว",
      viewOnlyDescription:
        "คุณมีสิทธิ์ดูการทดลองของผู้ป่วยรายนี้เท่านั้น ไม่สามารถเริ่มการจับคู่ใหม่ได้",
      cardTitle: "การจับคู่การทดลองทางคลินิก",
      toasts: {
        started: "เริ่มการจับคู่แล้ว",
        failed: "เริ่มการจับคู่ไม่สำเร็จ",
      },
      status: {
        running: "กำลังจับคู่",
        lastRun: "ครั้งล่าสุด",
        completedTemplate: "เสร็จสิ้น {distance}",
        failed: "ครั้งล่าสุดล้มเหลว",
        processing: "กำลังประมวลผลการทดลอง…",
      },
      matches: {
        none: "ยังไม่พบการทดลอง",
        singular: "บันทึกการทดลอง 1 รายการจากครั้งล่าสุด",
        plural: "บันทึกการทดลอง {count} รายการจากครั้งล่าสุด",
      },
      assessment: {
        label: "ระดับการประเมิน",
        optionTemplate: "สูงสุด {count} การทดลอง{s}",
        description: "เราจะรีวิวเชิงลึก {limit} การทดลองแรก",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "เพื่อนคู่คิดที่ช่วยให้ใจนิ่งขึ้นในทุกการเดินทางกับโรคมะเร็ง",
          subtitle:
            "Polaris รวบรวมเวชระเบียนของคุณ เน้นสิ่งที่ต้องใส่ใจ และทำให้ทีมผู้ดูแลของคุณสอดประสานกัน เพื่อให้การตัดสินใจมั่นคง ไม่เร่งรีบ",
          primaryCta: {
            label: "เข้าสู่ระบบ",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "สำรวจเส้นทาง",
            to: "#journey",
          },
          reassurance:
            "ผู้ป่วยควบคุมสิทธิ์เข้าถึง • ขั้นตอนเชื่อมโยงแหล่งข้อมูล • แนะนำให้แพทย์ตรวจทาน",
        },
        promises: [
          {
            title: "เข้าใจทุกเอกสาร",
            body: "อินไซต์ภาษาที่เข้าใจง่ายและบริบททางคลินิก ช่วยแปลงบันทึกจำหน่าย รายงานพยาธิวิทยา และผลแล็บ ให้เป็นขั้นตอนถัดไปที่ทำได้จริง",
          },
          {
            title: "นำหน้าไปด้วยกัน",
            body: "เห็นนัดหมาย งาน และการเปลี่ยนแปลงของไบโอมาร์กเกอร์ได้ในพริบตา แล้วแชร์สรุปให้คนที่ช่วยดูแลคุณ",
          },
          {
            title: "ถามได้อย่างมั่นใจ",
            body: "ผู้ช่วย Polaris อธิบายผล ช่วยร่างประเด็นคุย และจดจำสิ่งที่ทีมคุณพูดคุย เพื่อให้ไม่ต้องเริ่มใหม่จากศูนย์",
          },
        ],
        journey: {
          heading: "Polaris เดินเคียงข้างคุณอย่างไร",
          lead: "ตั้งแต่อัปโหลดครั้งแรกจนถึงทุกการติดตาม เราลดเสียงรบกวนเพื่อให้คุณได้หายใจ",
          steps: [
            {
              stage: "01",
              title: "รวบรวมและจัดระเบียบ",
              description:
                "อัปโหลด PDF สแกน หรือภาพจากอีเมล Polaris เก็บต้นฉบับอย่างปลอดภัย และสร้างบันทึกแบบมีโครงสร้างให้อัตโนมัติ",
              helper: "นำสิ่งที่คุณมีอยู่แล้วมาได้เลย—ไม่ต้องกรอกข้อมูลด้วยตนเอง",
            },
            {
              stage: "02",
              title: "เห็นสิ่งสำคัญ",
              description:
                "ค่าตรวจสำคัญ เหตุการณ์สำคัญของการรักษา และสรุปจาก AI อยู่เคียงกัน เพื่อให้คุณรู้สถานะล่าสุดเสมอ",
              helper: "ไทม์ไลน์ แนวโน้มไบโอมาร์กเกอร์ และเอกสารจะซิงก์ให้คุณและทีมดูแล",
            },
            {
              stage: "03",
              title: "เตรียมพร้อมก่อนพบแพทย์",
              description:
                "สร้างสรุปก่อนพบแพทย์พร้อมคำถามที่ควรถาม สิ่งที่ควรแจ้ง และแนวทางที่สอดคล้อง NCCN เพื่อทบทวน",
              helper: "ดาวน์โหลดหรือแชร์สรุปอย่างปลอดภัยให้ผู้ที่ร่วมพบแพทย์ได้",
            },
            {
              stage: "04",
              title: "แชร์และตัดสินใจร่วมกัน",
              description:
                "เชิญทีมผู้ดูแลเข้าสู่เวิร์กสเปซที่ควบคุมได้ หรือร่วมสนับสนุนข้อมูลแบบไม่ระบุตัวตนเพื่อการวิจัยตามเงื่อนไขของคุณ",
              helper:
                "คุณเลือกได้ว่าใครเห็นอะไร—ความยินยอมปรับได้ละเอียด เพิกถอนได้ และมีบันทึก",
            },
          ],
        },
        careNetwork: {
          heading: "สนับสนุนทีมของคุณด้วย",
          lead: "มะเร็งไม่ได้เกิดกับคนคนเดียว Polaris ทำให้ทุกคนสอดประสานกันโดยไม่เพิ่มงานให้คุณ",
          points: [
            {
              title: "สรุปที่แชร์ได้",
              body: "ส่งสรุปที่เหมาะกับครอบครัวหรือเพื่อน เพื่อให้พวกเขามาพร้อมข้อมูลและช่วยได้ตรงจุด",
            },
            {
              title: "โน้ตส่วนตัว",
              body: "บันทึกความรู้สึก เพิ่มคำถาม หรือจดคำแนะนำจากแพทย์—ทีมผู้ดูแลจะเห็นเฉพาะสิ่งที่คุณแชร์",
            },
            {
              title: "ความชัดเจนยามฉุกเฉิน",
              body: "พิมพ์หรือส่งออกภาพรวมการรักษาแบบหนึ่งหน้า สำหรับเหตุฉุกเฉินหรือพบผู้เชี่ยวชาญใหม่",
            },
          ],
          note: "สลับโหมดผู้ป่วยและโหมดทีมผู้ดูแลได้ตลอดเวลา Polaris จะปรับภาษา คำแนะนำ และการแจ้งเตือนให้เหมาะกับบทบาท",
        },
        metrics: [
          { label: "นาทีที่ประหยัดได้ก่อนพบแพทย์", value: "36" },
          { label: "เอกสารถูกแปลเป็นภาษาที่เข้าใจง่าย", value: "1,200+" },
          { label: "สมาชิกทีมผู้ดูแลที่ได้รับเชิญเข้าสู่เวิร์กสเปซ Polaris", value: "900+" },
        ],
        trust: {
          heading: "สร้างขึ้นเพื่อให้คุณวางใจ",
          lead: "เราผสาน AI สมัยใหม่กับกลไกความปลอดภัยทางคลินิก เพื่อให้คุณรู้เสมอว่าอินไซต์มาจากไหน",
          badges: [
            {
              label: "ข้อมูลยังเป็นของคุณ",
              body: "ที่เก็บข้อมูลเป็นของผู้ป่วย พร้อมการควบคุมความยินยอมที่ชัดเจน เข้ารหัสทั้งขณะจัดเก็บและรับส่ง",
            },
            {
              label: "AI ที่อธิบายได้",
              body: "ทุกคำแนะนำอ้างอิงเอกสารต้นทาง แนวทาง NCCN หรือเกณฑ์การทดลองที่ใช้ประกอบ",
            },
            {
              label: "สอดคล้องกับผู้เชี่ยวชาญ",
              body: "พัฒนาร่วมกับผู้เชี่ยวชาญด้านมะเร็งวิทยา และสอดคล้องมาตรฐาน NCCN เพื่อให้บทสนทนาอยู่บนหลักฐาน",
            },
          ],
        },
        dataTransparency: {
          heading: "ข้อมูลของคุณ อยู่ภายใต้การควบคุมของคุณ",
          description:
            "เราออกแบบ Polaris ให้คุณเห็นชัดว่าใช้ข้อมูลอย่างไร และเปลี่ยนใจได้ทุกเมื่อ",
          points: [
            {
              title: "ศูนย์ควบคุมความยินยอม",
              body: "ตรวจสอบคำขอวิจัยทุกครั้ง เพิกถอนการเข้าถึงได้ทันที และดูสถานะการชำระเงินแบบเรียลไทม์",
            },
            {
              title: "ประวัติพร้อมตรวจสอบ",
              body: "ทุกการดาวน์โหลดเอกสาร การรัน AI และการแชร์ให้ทีมผู้ดูแลจะถูกบันทึกไว้ เพื่ออ้างอิงหรือส่งออกภายหลัง",
            },
            {
              title: "ค่าใช้จ่าย AI โปร่งใส",
              body: "เราแสดงการใช้โทเค็นและรายละเอียดการประมวลผล เพื่อให้คุณเข้าใจว่าอัตโนมัติช่วยตรงไหนและมีค่าใช้จ่ายเท่าไร",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris เปลี่ยนโฟลเดอร์ที่เต็มไปด้วยไฟล์ให้กลายเป็นเรื่องราวการดูแลที่ชัดเจน ฉันกับน้องสาวรู้สึกพร้อมขึ้นมากทุกครั้งที่ไปพบแพทย์",
          attribution: "Maya & Lina, กำลังเดินทางกับมะเร็งเต้านมระยะที่ II ด้วยกัน",
        },
        outro: {
          heading: "พร้อมรู้สึกใจนิ่งขึ้นกับสิ่งที่จะเกิดขึ้นต่อไปหรือยัง?",
          body: "สร้างเวิร์กสเปซที่ปลอดภัย เชิญคนที่ช่วยดูแลคุณ และให้ Polaris จัดระเบียบแทนคุณ",
          primaryCta: {
            label: "สร้างบัญชี",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "เข้าสู่ระบบ",
            to: "/auth/sign-in",
          },
          note: "ไม่ต้องชำระเงิน นำเอกสารที่คุณมีอยู่แล้วมาได้เลย—เราจะเริ่มตรงนั้น",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "ภาพรวม Polaris วันนี้",
        todaysBriefLead:
          "นี่คือข้อมูลล่าสุดเกี่ยวกับเอกสาร นัดหมาย และสัญญาณสุขภาพของคุณ เลือกดูเท่าที่ต้องการและกลับมาได้ทุกเมื่อ",
        assistantTagline:
          "ผู้ช่วย Polaris ช่วยสรุปเอกสาร อธิบายการเปลี่ยนแปลงผลแล็บ และร่างประเด็นคุยสำหรับการพบแพทย์ครั้งถัดไป",
        metricLabels: {
          pendingDocuments: "รายการรอการตรวจทาน",
          upcomingEvents: "นัดหมายที่กำหนดไว้",
          assistantStatus: "สถานะการวิเคราะห์แนวทาง",
          totalDocuments: "เอกสารที่จัดระเบียบแล้ว",
          careTeam: "คนในวงดูแลของคุณ",
          biomarkers: "สัญญาณสุขภาพที่ติดตาม",
          assistantResponses: "คำตอบจาก AI สัปดาห์นี้",
        },
        aiSummaryCallToActions: [
          "ตรวจทานเอกสารล่าสุด",
          "ดูสัญญาณสุขภาพของคุณ",
          "บันทึกความรู้สึกของคุณ",
        ],
        encouragement:
          "ความก้าวหน้าไม่ใช่เส้นตรง Polaris ช่วยจัดระเบียบ เพื่อให้คุณโฟกัสกับการพักผ่อนเมื่อจำเป็น",
      },
      reminderContent: {
        title: "ค่อย ๆ ก้าวต่อไปอย่างอ่อนโยน",
        description:
          "ตั้งความถี่และช่องทางที่รู้สึกเป็นกำลังใจ—สรุปทางอีเมล แจ้งเตือนทาง SMS หรือเช็กอินในแอป",
        cadenceLabels: {
          daily: "เช็กอินรายวัน",
          weekly: "สรุปรายสัปดาห์",
          monthly: "ภาพรวมรายเดือน",
        },
        channelDescriptions: {
          email: "การเตือนทางอีเมลรวมเอกสารใหม่ นัดหมายที่กำลังจะมาถึง และไฮไลต์ผลแล็บ",
          sms: "การเตือนทาง SMS จะส่งอย่างนุ่มนวลเมื่อคุณอยู่ห่างจากคอมพิวเตอร์",
          push: "การแจ้งเตือนแบบพุชจะแสดงเมื่อคุณลงชื่อเข้าใช้เว็บแอป",
        },
        previewHeading: "ตัวอย่างการเตือนความจำ",
        previewBody:
          "สวัสดีตอนเช้า! มีผลแล็บใหม่ 1 รายการพร้อมให้ตรวจทาน พรุ่งนี้ 14:30: ติดตามอาการกับแพทย์มะเร็งวิทยาที่ North Clinic แตะเพื่อเปิดเอกสารใน Polaris",
      },
    },
    marketplace: {
      consentStatus: {
        pending: "รอดำเนินการ",
        active: "ใช้งาน",
        revoked: "เพิกถอน",
      },
      overview: {
        title: "การดูแลการมีส่วนร่วมด้านวิจัยและพัฒนา",
        descriptionTemplate:
          "ตรวจสอบคำเชิญแคมเปญ สถานะความยินยอม และประวัติการส่งออกสำหรับ {name}",
        stats: {
          eligibleCampaigns: "แคมเปญที่มีสิทธิ์",
          eligibleHint: "ตามตัวกรองกลุ่มตัวอย่าง",
          activeConsents: "ความยินยอมที่ใช้งาน",
          activeHint: "ไม่รวมความยินยอมที่รอดำเนินการหรือถูกเพิกถอน",
          exportsRecorded: "การส่งออกที่บันทึก",
          exportsHint: "รวมการส่งออกที่อยู่ในคิวและเสร็จสมบูรณ์",
        },
      },
      matches: {
        title: "การจับคู่กลุ่มตัวอย่าง",
        description:
          "ระบบอัตโนมัติของ Polaris จะรีเฟรชการจับคู่ทุกคืน ใช้รายการนี้เพื่อแนะนำการสนทนากับผู้ดูแลก่อนเริ่มการส่งออก",
        empty: "ยังไม่มีการจับคู่กลุ่มตัวอย่าง",
        headers: {
          campaign: "แคมเปญ",
          reason: "เหตุผล",
          matched: "จับคู่เมื่อ",
        },
        reasonFallback: "ตรงตามตัวกรองกลุ่มตัวอย่าง",
      },
      campaigns: {
        title: "คำเชิญแคมเปญ",
        description:
          "เปิด/ปิดความยินยอมจากหน้าหลักของผู้ป่วย ทีมสนับสนุนสามารถเรียกการส่งออกใหม่ด้านล่างเมื่อความยินยอมเปิดใช้งาน",
        empty: "ยังไม่มีแคมเปญที่ออกให้ผู้ป่วยรายนี้",
        headers: {
          campaign: "แคมเปญ",
          organization: "องค์กร",
          consent: "ความยินยอม",
          reward: "ค่าตอบแทน",
          updated: "อัปเดตเมื่อ",
          actions: "การดำเนินการ",
        },
        invitePending: "กำลังดำเนินการเชิญ",
        independent: "อิสระ",
      },
      exports: {
        title: "บันทึกการส่งออก",
        description:
          "ติดตามการส่งออกข้อมูลที่ไม่ระบุตัวตนและสถานะการชำระเงินสำหรับแต่ละแคมเปญ",
        empty: "ยังไม่มีการส่งออก",
        headers: {
          campaign: "แคมเปญ",
          exported: "ส่งออกเมื่อ",
          sections: "ส่วน",
          records: "รายการ",
          payment: "การชำระเงิน",
          reference: "หมายเลขอ้างอิง",
          download: "ดาวน์โหลด",
        },
        paymentStatus: {
          pending: "รอดำเนินการ",
          processing: "กำลังดำเนินการ",
          paid: "ชำระแล้ว",
          failed: "ล้มเหลว",
        },
        copyReference: "คัดลอกหมายเลขอ้างอิงการจ่ายเงิน",
        copied: "คัดลอกแล้ว",
        download: "ดาวน์โหลด",
        expiresLabel: "หมดอายุ {datetime}",
        linkExpired: "ลิงก์หมดอายุ",
      },
      actions: {
        export: "สร้างการส่งออก",
        exporting: "กำลังส่งออก…",
      },
      toasts: {
        exportCreated: "สร้างการส่งออกแล้ว",
        exportQueued: "งานส่งออกอยู่ในคิว ติดตามความคืบหน้าด้านล่าง",
        exportQueuedWithCount:
          "จัดคิว {count} รายการสำหรับการส่ง ติดตามความคืบหน้าด้านล่าง",
        exportFailed: "ส่งออกข้อมูลไม่สำเร็จ",
        referenceCopied: "คัดลอกหมายเลขอ้างอิงแล้ว",
        referenceCopyFailed: "ไม่สามารถคัดลอกหมายเลขอ้างอิงได้",
        clipboardUnavailable: "ไม่สามารถเข้าถึงคลิปบอร์ดได้",
      },
      common: {
        na: "ไม่มีข้อมูล",
        notAvailable: "ไม่พร้อมใช้งาน",
      },
    },
  },
  dashboard: {
    molecularTumorBoard: {
      breadcrumb: "ช่วยอ่านรายงานจีโนม",
      pageTitle: "ช่วยอ่านรายงานจีโนม",
      mobileSummary: {
        text: "รับบทสรุปรายงานพยาธิวิทยาและจีโนมิกส์ที่ชัดเจนยิ่งขึ้น เพื่อช่วยให้คุณเตรียมตัวสำหรับการเข้ารับการตรวจครั้งต่อไป",
        nextStep: "สร้างรายงาน",
      },
      title: "ช่วยอ่านรายงานจีโนม",
      description:
        "สรุปรายงานพยาธิวิทยาและรายงานจีโนมของคุณให้อ่านง่ายขึ้น ใช้เมื่อคุณกำลังทบทวนผลตรวจหรือเตรียมคำถามสำหรับทีมดูแลของคุณ",
      printHeader: {
        title: "รายงานคณะกรรมการเนื้องอกระดับโมเลกุลของ Polaris",
        subtitle: "การตีความมะเร็งวิทยาแบบแม่นยำจากรายงานพยาธิวิทยาและจีโนม",
      },
      actions: {
        generate: "สร้างรายงาน",
        refresh: "รีเฟรชสถานะ",
        openDocuments: "เปิดเอกสาร",
        recheckSources: "ตรวจสอบรายงานอีกครั้ง",
        creditCost: "ใช้เครดิต {credits} ต่อรายงาน",
        copy: "คัดลอกรายงาน",
        retry: "ลองสร้างใหม่อีกครั้ง",
        print: "พิมพ์รายงาน",
      },
      requirements: {
        pathology: "รายงานพยาธิวิทยา",
        genomics: "รายงานพันธุกรรม/การกลายพันธุ์",
        found: "พบแล้ว",
        missing: "ขาด",
        updatedLabel: "อัปเดตแล้ว",
        missingPathology:
          "อัปโหลดรายงานพยาธิวิทยา (หรือระบุประเภทเอกสารว่า “pathology”).",
        missingGenomics:
          "อัปโหลดรายงานจีโนม/การกลายพันธุ์ (หรือระบุประเภทเอกสารว่า “genomic”, “mutation” หรือ “NGS”).",
        hint: "เคล็ดลับ: หากอัปโหลดรายงานแล้วแต่ยังไม่ถูกตรวจพบ ให้เปิดรายละเอียดเอกสาร (เอกสาร → การดำเนินการ → ดูรายละเอียด) แล้วอัปเดตชื่อหรือประเภทเอกสารให้มีคำว่า “pathology” และ “genomic”.",
      },
      sections: {
        executive: "บทสรุปทางคลินิกสำหรับผู้บริหาร",
        variants: "การวิเคราะห์ตัวแปรและความสำคัญทางชีวภาพ",
        pathway: "การวิเคราะห์เส้นทางสัญญาณ",
        therapeutic: "ผลกระทบต่อการรักษา",
        immunotherapy: "การประเมินภูมิคุ้มกันบำบัด",
        cellTherapy: "การประเมินเซลล์บำบัด",
        hereditary: "ความเสี่ยงมะเร็งทางพันธุกรรม",
        references: "เอกสารอ้างอิง",
        patientBottomLine: "สรุปสำหรับผู้ป่วย (ประเด็นสำคัญ)",
        caseFacts: "สิ่งที่เราอ่านจากรายงานของคุณ (ข้อเท็จจริงเท่านั้น)",
        keyTakeaways: "ประเด็นสำคัญ (ตอนนี้อะไรสำคัญที่สุด)",
        variantInterpretation: "การตีความตัวแปรทีละรายการ (ต่อการเปลี่ยนแปลง)",
        trials: "การทดลองทางคลินิก",
        nextSteps: "ขั้นตอนถัดไปที่แนะนำ + คำถามสำหรับทีมดูแล",
        uncertainty: "ข้อมูลที่ขาดหาย / ความไม่แน่นอน",
      },
      sectionsShort: {
        executive: "สรุป",
        variants: "ตัวแปร",
        pathway: "เส้นทาง",
        therapeutic: "การรักษา",
        immunotherapy: "ภูมิคุ้มกัน",
        cellTherapy: "เซลล์บำบัด",
        hereditary: "พันธุกรรม",
        references: "อ้างอิง",
        patientBottomLine: "สรุป",
        caseFacts: "ข้อเท็จจริง",
        keyTakeaways: "ประเด็น",
        variantInterpretation: "รายละเอียดตัวแปร",
        trials: "ทดลอง",
        nextSteps: "ถัดไป",
        uncertainty: "ไม่แน่นอน",
      },
      patientOverview: {
        backToOverview: "กลับไปยังภาพรวม",
        disclaimerTitle: "สำคัญ",
        disclaimerDescription:
          "รายงานนี้มีไว้เพื่อการให้ข้อมูลและอาจไม่ครบถ้วน โปรดยืนยันรายละเอียดในรายงานต้นฉบับของคุณและปรึกษากับทีมดูแลของคุณ",
        summaryTitle: "ภาษาง่าย ๆ",
        summaryDescription: "สรุปสั้น ๆ จากรายงานพยาธิวิทยาและจีโนมิกส์ของคุณ",
        summaryEmpty:
          "เราไม่พบส่วนสรุปสั้น ๆ ในรายงานนี้ เปิดรายงานฉบับเต็มเพื่อดูรายละเอียด",
        factsTitle: "สิ่งที่เราอ่านจากรายงานของคุณ",
        factsDescription: "ข้อมูลที่ดึงตรงจากข้อความรายงานพยาธิวิทยา/จีโนมที่คุณอัปโหลด",
        factsEmpty: "ไม่พบส่วนข้อเท็จจริงอย่างชัดเจน เปิดรายงานฉบับเต็มเพื่อดูรายละเอียด",
        keyTakeawaysTitle: "ตอนนี้อะไรสำคัญที่สุด",
        keyTakeawaysDescription: "ประเด็นที่ควรคุยในนัดพบแพทย์มะเร็งครั้งถัดไป",
        keyTakeawaysEmpty: "ไม่พบส่วนประเด็นสำคัญ เปิดรายงานฉบับเต็มเพื่อดูรายละเอียด",
        variantsTitle: "การเปลี่ยนแปลงยีนสำคัญที่กล่าวถึง",
        variantsDescription:
          "หากมีอะไรดูผิดปกติ ให้ยึดตามรายงานจีโนมิกส์ต้นฉบับ (OCR อาจมีข้อผิดพลาด)",
        variantsEmpty:
          "เปิดรายงานฉบับเต็มเพื่อดูรายละเอียดการแยกยีน/ตัวแปร (variant) ทั้งหมด",
        openVariantDetails: "เปิดรายละเอียดยีน/ตัวแปร (variant)",
        nextStepsTitle: "ทำอะไรต่อไป",
        nextStepsDescription: "แนวคิดบางส่วนเพื่อช่วยให้คุณใช้รายงานนี้ได้อย่างปลอดภัย",
        nextSteps: [
          "นำรายงานนี้ไปนัดครั้งถัดไป (หรือแชร์ให้วงสนับสนุนของคุณ)",
          "ถามว่าการเปลี่ยนแปลงยีนใดสำคัญที่สุดในตอนนี้ และมีอะไรที่ยังไม่แน่ชัดหรือไม่",
          "ถามเกี่ยวกับการรักษาแบบมุ่งเป้า (targeted therapy), ภูมิคุ้มกันบำบัด และการทดลองทางคลินิกที่อาจเหมาะกับคุณ",
          "ถามว่ามีการแนะนำให้รับคำปรึกษาทางพันธุกรรมสำหรับคุณหรือครอบครัวหรือไม่",
        ],
        uncertaintyTitle: "สิ่งที่ยังไม่แน่ชัดหรือข้อมูลที่ขาดหาย",
        uncertaintyDescription: "ช่องว่างหรือความคลุมเครือของข้อมูลที่อาจเปลี่ยนการตีความ",
        uncertaintyEmpty:
          "ไม่พบส่วนความไม่แน่นอนอย่างชัดเจน เปิดรายงานฉบับเต็มเพื่อตรวจทานรายละเอียด",
        openReferences: "ดูเอกสารอ้างอิง",
        openClinicalDetails: "ดูรายงานฉบับเต็ม",
        questionsTitle: "คำถามที่ควรถาม",
        questionsDescription: "ใช้เพื่อช่วยนำการสนทนากับทีมดูแลของคุณ",
        questions: [
          "ผลการตรวจใดสำคัญที่สุดต่อการตัดสินใจรักษาของฉัน?",
          "มีผลลัพธ์ใดที่ไม่แน่ชัดหรือขาดหายไปจากรายงานของฉันหรือไม่?",
          "มีผลการตรวจใดบ่งชี้ว่าควรถามเรื่องการรักษาแบบมุ่งเป้าหรือการทดลองทางคลินิกหรือไม่?",
          "ภูมิคุ้มกันบำบัดมีแนวโน้มช่วยฉันได้หรือไม่ และเพราะเหตุใด?",
          "ฉันควรพิจารณารับคำปรึกษาทางพันธุกรรมเกี่ยวกับความเสี่ยงมะเร็งที่ถ่ายทอดทางพันธุกรรมหรือไม่?",
        ],
      },
      history: {
        title: "ประวัติ",
        description: "เปิดรายงานการตีความพยาธิวิทยาระดับโมเลกุลก่อนหน้าอีกครั้ง.",
        empty: "ยังไม่มีรายงานการตีความพยาธิวิทยาระดับโมเลกุล",
        runLabel: "รอบ",
        reportReadyLabel: "รายงานพร้อมแล้ว",
        runNumberTemplate: "รอบ #{id}",
      },
      viewer: {
        title: "รายงาน",
        description: "รีเฟรชเพื่อดึงสถานะการวิเคราะห์ระดับโมเลกุลล่าสุด",
        documentsLabel: "เอกสาร",
        empty: "เลือกรอบเพื่อดูสถานะและผลลัพธ์.",
        emptyDescription: "เลือกรอบจากประวัติหรือเริ่มการวิเคราะห์ใหม่เพื่อดูผลลัพธ์ที่นี่.",
        runCreated: "สร้างเมื่อ",
        deepResearchAgent: "คณะกรรมการเนื้องอกระดับโมเลกุลด้วย AI",
        processingHint: "การวิเคราะห์ระดับโมเลกุลกำลังทำงาน รีเฟรชอีกสักครู่เพื่อรับรายงาน",
        queuedHint: "อยู่ในคิว รีเฟรชอีกไม่นานเพื่อตรวจสอบความคืบหน้า.",
        failedHint: "งานวิเคราะห์ล้มเหลว คุณสามารถรันใหม่หลังตรวจสอบรายงาน",
        emptyReportHint: "ยังไม่มีรายงาน รีเฟรชเพื่อตรวจสอบความสมบูรณ์.",
        references: {
          openSource: "เปิดแหล่งที่มา",
          empty:
            "ไม่สามารถแยกรายการอ้างอิงแบบมีหมายเลขได้โดยอัตโนมัติ จะแสดง Markdown อ้างอิงดิบด้านล่าง",
        },
      },
      status: {
        queued: "อยู่ในคิว",
        processing: "กำลังวิจัย",
        completed: "เสร็จสิ้น",
        failed: "ล้มเหลว",
      },
      errors: {
        unknown_intent: "การดำเนินการไม่รู้จัก.",
        missing_sources: "โปรดอัปโหลดทั้งรายงานพยาธิวิทยาและรายงานจีโนม/การกลายพันธุ์.",
        task_id_required: "จำเป็นต้องมีรหัสงาน.",
        payment_required: "เติมเครดิตเพื่อสร้างรายงาน.",
        unknown_error: "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ.",
      },
      toasts: {
        started: "เริ่มการช่วยอ่านรายงานจีโนมแล้ว",
        refreshed: "อัปเดตสถานะแล้ว.",
        alreadyLatest: "รายงานล่าสุดตรงกับข้อมูลปัจจุบันแล้ว",
        failed: "เกิดข้อผิดพลาด โปรดลองอีกครั้ง.",
        paymentRequired: "เติมเครดิตเพื่อสร้างรายงาน การวิเคราะห์นี้ใช้ {credits} เครดิต.",
        copied: "คัดลอกรายงานไปยังคลิปบอร์ดแล้ว",
      },
    },
    title: "หน้าแรก",
    uploadDocument: "อัปโหลดบันทึก",
    reviewTimeline: "ดูไทม์ไลน์",
    inviteSupportTeam: "เชิญใครสักคน",
    getSecondOpinion: "ความเห็นที่สอง",
    greeting: "สวัสดี {preferredName}!",
    greetingFallback: "สวัสดี!",
    header: {
      assistant: {
        ready: "ผู้ช่วยพร้อมใช้งาน",
        inactive: "ผู้ช่วยไม่ทำงาน",
        lastSessionTemplate: "เซสชันล่าสุด {timestamp}",
        promptsTemplate: "พรอมป์ต์ {count}",
        promptsThisWeekLabel: "คำถามสัปดาห์นี้",
        repliesTemplate: "คำตอบ {count}",
      },
      careCircle: {
        label: "วงดูแล",
        membersSingular: "วงดูแล {count} คน",
        membersPlural: "วงดูแล {count} คน",
      },
      quickActions: "การทำงานด่วน",
    },
    sidebar: {
      patientHub: "ศูนย์ผู้ป่วย",
      carePlanVersionTemplate: "แผนการดูแล v{version}",
      items: {
        overview: "หน้าแรก",
        supportTeam: "วงดูแล",
        documents: "บันทึกของฉัน",
        selfReports: "บันทึกอาการ",
        todos: "งาน",
        messages: "ข้อความ",
        timeline: "ไทม์ไลน์",
        biomarkers: "ผลแล็บ",
        guidelines: "แนวทางการดูแล",
        deepSearch: "ค้นคว้า",
        molecularTumorBoard: "ช่วยอ่านรายงานจีโนม",
        trials: "การทดลองทางคลินิก",
        assistant: "ผู้ช่วย",
        marketplace: "ร่วมวิจัย",
        explore: "สำรวจ",
      },
    },
    bottomNav: {
      ariaLabel: "แถบนำทางด้านล่าง",
      items: {
        home: "หน้าแรก",
        assistant: "ผู้ช่วย",
        documents: "บันทึก",
        todos: "งาน",
        timeline: "ไทม์ไลน์",
        explore: "สำรวจ",
        messages: "ข้อความ",
        patients: "ผู้ป่วย",
        more: "เพิ่มเติม",
      },
    },
    explore: {
      breadcrumb: "สำรวจ",
      pageTitle: "สำรวจเครื่องมือ",
      pageDescription: "เครื่องมือเพิ่มเติมเมื่อคุณพร้อมดูรายละเอียดมากขึ้น",
      openTool: "เปิด",
      runAll: {
        title: "เรียกใช้การวิเคราะห์ทั้งหมด",
        description:
          "เริ่มการวิเคราะห์แนวทาง, ความเห็นที่สอง, การทดลองทางคลินิก และการวิเคราะห์ระดับโมเลกุลพร้อมกัน",
        button: "เรียกใช้ทั้งหมด",
        running: "กำลังเริ่มต้น...",
        earlierSnapshot:
          "ผลลัพธ์เหล่านี้อ้างอิงสแนปช็อตผู้ป่วยก่อนหน้า เริ่มการวิเคราะห์ใหม่เพื่อรวมเวชระเบียนที่ใหม่กว่า",
        toasts: {
          started: "เริ่มการวิเคราะห์ทั้งหมดแล้ว",
          partialFailureTemplate: "เริ่มงานแล้วแต่พบปัญหา ไม่สามารถเริ่ม: {tools}",
          allFailedTemplate: "ไม่สามารถเริ่มการวิเคราะห์ได้ ไม่สามารถเริ่ม: {tools}",
          noRecommendations:
            "ยังไม่มีคำแนะนำตามแนวทางที่พร้อมใช้งานในขณะนี้ กรุณาลองใหม่ภายหลัง",
          paymentRequired: "เครดิตไม่เพียงพอที่จะเรียกใช้การวิเคราะห์ทั้งหมด",
          failed: "ไม่สามารถเรียกใช้การวิเคราะห์ทั้งหมดได้ในขณะนี้",
        },
      },
      tools: {
        guidelines: {
          description: "เปรียบเทียบบันทึกของคุณกับแนวทางการดูแล และรับคำถามที่ควรถามแพทย์",
        },
        secondOpinion: {
          description: "การทบทวนแบบมีโครงสร้างที่ช่วยชี้ประเด็นสำหรับคุยกับแพทย์ของคุณ",
        },
        deepSearch: {
          description: "ค้นหาและสรุปงานวิจัยทางการแพทย์พร้อมการอ้างอิง",
        },
        trials: {
          description: "สำรวจการทดลองทางคลินิกที่อาจเหมาะกับการวินิจฉัยและประวัติของคุณ",
        },
        molecularTumorBoard: {
          description: "ทำความเข้าใจรายงานจีโนมและพยาธิวิทยาด้วยภาษาที่ชัดเจนและง่ายขึ้น",
        },
        selfReports: {
          description: "บันทึกอาการ ผลข้างเคียง และความรู้สึกของคุณตามเวลา",
        },
        messages: {
          description: "ส่งข้อความอย่างปลอดภัยกับวงดูแลของคุณ",
        },
        marketplace: {
          description: "เลือกมีส่วนร่วมแบ่งปันข้อมูลเพื่อการวิจัย (ด้วยความยินยอม)",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "ทีมสนับสนุน",
      recentPatients: "ผู้ป่วยล่าสุด",
      supportHub: "ศูนย์ช่วยเหลือ",
      proxyPatients: "ผู้ป่วยตัวแทน",
      proxyPatientsCountTemplate: "ผู้ป่วยตัวแทน ({count})",
      patientsCountTemplate: "คนที่ฉันช่วยดูแล ({count})",
      items: {
        overview: "หน้าแรก",
        myPatients: "คนที่ฉันช่วยดูแล",
        todos: "งาน",
        messages: "ข้อความ",
      },
      roleCard: {
        title: "บทบาทการช่วยดูแล",
        description: "คุณสามารถดูบันทึกที่ถูกแชร์และส่งข้อความอย่างปลอดภัย ตามสิทธิ์ที่แต่ละคนให้",
      },
    },
    overview: {
      title: "หน้าแรกของคุณ",
      breadcrumb: "ภาพรวม",
      welcomeBack: "ยินดีต้อนรับกลับมา",
      healthSummary: "สรุปสุขภาพปัจจุบันของคุณ",
      mobileSummary: {
        ...patientOverviewMobileSummaryFallback,
        withTasks: "คุณมีงานที่ค้างอยู่ {count} งานให้ตรวจสอบ",
        withDocuments: "กำลังประมวลผลบันทึกล่าสุดของคุณ",
        allClear: "ทุกอย่างดูดี ตรวจสอบไทม์ไลน์ของคุณเพื่อดูอัปเดต",
        nextStep: "ดูรายละเอียด",
      },
      nextSteps: {
        firstTimeTitle: "เริ่มตรงนี้",
        firstTimeDescription:
          "อัปโหลดบันทึกแรกของคุณ แล้วเราจะจัดระเบียบรายละเอียดสำคัญให้",
        title: "ขั้นตอนถัดไป",
        description: "เช็กลิสต์สั้น ๆ เพื่อช่วยให้คุณรู้สึกเป็นระเบียบมากขึ้น",
        allSetTitle: "ตั้งค่าเรียบร้อยแล้ว",
        allSetDescription: "เลือกสิ่งที่คุณอยากทำต่อไป",
        progressTemplate: "เสร็จแล้ว {completed} จาก {total}",
        addTask: "เพิ่มงาน",
        steps: {
          upload: "อัปโหลดบันทึก",
          invite: "เชิญใครสักคนเข้าวงดูแลของคุณ",
          tasksOrNotes: "เพิ่มงานหรือบันทึกอาการ",
        },
      },
      pendingReviews: "สิ่งที่ต้องตรวจสอบ",
      document: "เอกสาร",
      documents: "เอกสาร",
      upcomingEvents: "กิจกรรมเร็ว ๆ นี้",
      none: "ไม่มี",
      assistantStatus: "สถานะการวิเคราะห์แนวทาง",
      ready: "พร้อมใช้งาน",
      wakingUp: "กำลังเริ่มต้น",
      totalDocuments: "เอกสารทั้งหมด",
      timelineEventsTracked: "เหตุการณ์ในไทม์ไลน์",
      biomarkersTracked: "ตัวชี้วัดทางชีวภาพที่ติดตาม",
      selfReportsThisWeek: "รายงานตนเองสัปดาห์นี้",
      latestDocuments: "เอกสารล่าสุด",
      latestDocumentsDescription: "เอกสารที่คุณเพิ่มล่าสุดและสถานะการประมวลผล",
      buildYourHealthRecord: "สร้างบันทึกสุขภาพของคุณ",
      buildYourHealthRecordDescription:
        "เริ่มต้นง่าย ๆ เพียงอัปโหลดเวชระเบียนฉบับแรก Polaris จะจัดระเบียบ สร้างสรุป และบันทึกลงในไทม์ไลน์ให้อัตโนมัติ",
      uploadDocumentAction: "อัปโหลดเอกสาร",
      autoExtractTip:
        "Polaris จะดึงข้อมูลการวินิจฉัย ยา และตัวชี้วัดทางชีวภาพโดยอัตโนมัติ เพื่อให้ข้อมูลปรากฏทั่วทั้งระบบในไม่กี่วินาที",
      untitledDocument: "เอกสารไม่มีชื่อ",
      uploaded: "อัปโหลดแล้ว",
      recentTimelineEvents: "เหตุการณ์ล่าสุดในไทม์ไลน์",
      recentTimelineEventsDescription:
        "เหตุการณ์สำคัญและกิจกรรมต่าง ๆ บนเส้นทางสุขภาพของคุณ",
      timelineStartsHere: "เริ่มต้นเส้นทางสุขภาพของคุณที่นี่",
      timelineStartsHereDescription:
        "เมื่อคุณเพิ่มเอกสาร เหตุการณ์สำคัญจะปรากฏขึ้นโดยอัตโนมัติ คุณยังสามารถเพิ่มกิจกรรมอื่น ๆ เองได้ เช่น การนัดหมาย หรือการรักษา",
      openTimeline: "เปิดไทม์ไลน์",
      visitBrief: "ต้องการสรุปสำหรับการพบแพทย์?",
      visitBriefDescription:
        "ไปที่ไทม์ไลน์เพื่อสร้างสรุปที่พิมพ์ได้ สำหรับนำไปใช้ในการนัดหมายครั้งต่อไป",
      createTimelineEntry: "สร้างรายการไทม์ไลน์",
      biomarkerHighlights: "ไฮไลท์ตัวชี้วัดทางชีวภาพ",
      biomarkerHighlightsDescription:
        "ผลตรวจทางห้องปฏิบัติการล่าสุดและข้อมูลเชิงลึกจาก AI",
      trackedBiomarker: "ตัวชี้วัดที่ติดตาม",
      trackedBiomarkers: "ตัวชี้วัดที่ติดตาม",
      flaggedValue: "ค่าที่ควรระวัง",
      flaggedValues: "ค่าที่ควรระวัง",
      trackFirstBiomarker: "เริ่มติดตามตัวชี้วัดแรกของคุณ",
      trackFirstBiomarkerDescription:
        "บันทึกผลแล็บล่าสุดเพื่อติดตามแนวโน้มและรับแจ้งเตือนจาก AI เมื่อมีการเปลี่ยนแปลงที่สำคัญ",
      logBiomarker: "บันทึกผลตรวจ",
      baselineLabsTip:
        "ลองนำผลแล็บย้อนหลัง 90 วันมาใส่ดูสิ Polaris จะช่วยเน้นค่าที่อยู่นอกเกณฑ์ปกติให้ทันที",
      observed: "ตรวจพบ",
      range: "ช่วงปกติ",
      selfReportedNotes: "บันทึกอาการด้วยตนเอง",
      selfReportedNotesDescription: "รายการอาการและบันทึกล่าสุดของคุณ",
      entryLogged: "รายการที่บันทึก",
      entriesLogged: "รายการที่บันทึก",
      categoryTracked: "หมวดหมู่ที่ติดตาม",
      categoriesTracked: "หมวดหมู่ที่ติดตาม",
      highSeverityNote: "บันทึกระดับความรุนแรงสูง",
      highSeverityNotes: "บันทึกระดับความรุนแรงสูง",
      captureHowYouFeel: "บันทึกความรู้สึกของคุณ",
      captureHowYouFeelDescription:
        "การจดบันทึกสั้น ๆ ทุกวันช่วยให้ทีมดูแลเห็นภาพรวมว่าอะไรได้ผลดี โดยเริ่มจากอาการ อารมณ์ หรือผลข้างเคียงของยา",
      addSelfReport: "เพิ่มบันทึก",
      sharingPatternTip:
        "อยากแชร์ข้อมูลให้ทีมผู้ดูแลรู้ไหม? ลองแท็กบันทึกของคุณเพื่อให้พวกเขาได้รับอัปเดตในสรุปประจำวัน",
      symptom: "อาการ:",
      unableToLoadDashboard: "ไม่สามารถโหลดหน้าแรกได้",
      unableToLoadDashboardDescription: "โปรดรีเฟรชหน้าจอหรือลองใหม่อีกครั้งในอีกสักครู่",
      workflowIllustrations: {
        title: "เส้นทางของคุณกับ Polaris",
        description:
          "เปลี่ยนเวชระเบียนที่ซับซ้อนให้เป็นไทม์ไลน์ที่เข้าใจง่าย หน้าแรกติดตามผลตรวจ และคำแนะนำทางคลินิกที่ชัดเจนใน 3 ขั้นตอน",
        cta: "เริ่มต้นเลย",
        steps: {
          uploadRecords: {
            title: "อัปโหลดเวชระเบียน",
            description:
              "เพียงลากไฟล์ภาพวินิจฉัย โน้ตแพทย์ หรือผลแล็บมาวาง Polaris จะจัดระเบียบและดึงข้อมูลสำคัญอย่างตัวชี้วัด ยา และบริบทการรักษาออกมาให้อัตโนมัติ",
            badge: "เอกสาร",
          },
          seeTimeline: {
            title: "ดูไทม์ไลน์ของคุณ",
            description:
              "เอกสารทุกฉบับจะถูกนำไปสร้างเป็นไทม์ไลน์ใน Polaris พร้อมเน้นเหตุการณ์สำคัญและผลตรวจ เพื่อให้คุณติดตามแนวโน้มสุขภาพได้โดยไม่ต้องพึ่งตารางสเปรดชีต",
            badge: "ไทม์ไลน์",
          },
          reviewGuidelines: {
            title: "ทบทวนแนวทางการรักษา",
            description:
              "เปรียบเทียบแผนการรักษาของคุณกับแนวทางมาตรฐานระดับโลก (เช่น NCCN/ESMO) เพื่อดูว่ามีส่วนไหนที่ขาดไป และเตรียมพร้อมสำหรับการพูดคุยกับแพทย์",
            badge: "แนวทาง",
          },
        },
        advanced: {
          title: "เครื่องมือขั้นสูง",
          badge: "ฟีเจอร์ Pro",
          description: "ผู้ช่วยอัจฉริยะสำหรับการค้นคว้าเชิงลึกและวางแผนการดูแล",
          tools: {
            secondOpinion: {
              title: "สรุปสำหรับขอความเห็นที่สอง",
              description:
                "รวบรวมข้อมูลจาก Polaris เป็นสรุปพร้อมใช้ ไฮไลท์ผลตรวจสำคัญ คำถามที่ควรสงสัย และแนวทางการติดตามผลที่แนะนำ",
              tag: "ทบทวนการดูแล",
              highlights: ["สรุปการรักษา", "คำถามถึงผู้เชี่ยวชาญ"],
            },
            deepSearch: {
              title: "พื้นที่ทำงานค้นหาข้อมูลเชิงลึก",
              description:
                "ตั้งคำถามที่ซับซ้อนเกี่ยวกับเอกสาร งานวิจัยล่าสุด หรือข้อมูลอ้างอิง แล้วให้ Polaris หาคำตอบพร้อมแหล่งอ้างอิงที่เชื่อถือได้",
              tag: "วิจัย",
              highlights: ["คำตอบจากหลายเอกสาร", "บันทึกข้อมูลสำคัญ"],
            },
            trialMatching: {
              title: "จับคู่การทดลองทางคลินิก",
              description:
                "ค้นหาการทดลองที่ตรงกับผลตรวจ การวินิจฉัย พื้นที่ และประวัติการรักษาของคุณได้อย่างรวดเร็วและแม่นยำ",
              tag: "ทางเลือกใหม่",
              highlights: ["กรองตามคุณสมบัติ", "ติดตามผลในคลิกเดียว"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "หน้าแรกทีมผู้ดูแล",
      metaTitle: "หน้าแรกทีมผู้ดูแล",
      nameFallback: "สมาชิกทีมผู้ดูแล",
      breadcrumb: "หน้าแรก",
      goToQueue: "ไปที่คิว",
      myPatients: "ผู้ป่วยของฉัน",
      welcomeBack: "ยินดีต้อนรับกลับ, {name}!",
      supportingPatient: "คุณกำลังสนับสนุนผู้ป่วย {count} คน",
      supportingPatients: "คุณกำลังสนับสนุนผู้ป่วย {count} คน",
      description:
        "นี่คือพื้นที่ของคุณในการจัดการคำเชิญ ตรวจสอบการอัปเดต และสื่อสารอย่างปลอดภัย",
      professionalMembership: {
        title: "สมาชิก",
        enabledBadge: "มืออาชีพ",
        disabledBadge: "มาตรฐาน",
        enabledDescription:
          "สมาชิกแบบมืออาชีพเปิดใช้งานแล้ว คุณสามารถใช้ตัวสร้างข้อมูลคลินิก HIS/EMR และเครื่องมือให้ความรู้ผู้ป่วยได้จากแดชบอร์ดนี้",
        disabledDescription: "บัญชีนี้ยังไม่ได้เปิดใช้งานสมาชิกแบบมืออาชีพ",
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
        title: "เครื่องมือสำหรับมืออาชีพ",
        badge: "มืออาชีพ",
        description:
          "เปิดใช้รายงานสำหรับบุคลากรทางคลินิกของผู้ป่วยพร็อกซีได้โดยตรงจากแดชบอร์ด",
        hisExportTitle: "ตัวสร้างข้อมูลคลินิก HIS/EMR",
        hisExportDescription:
          "สร้างข้อมูลคลินิกแบบมีโครงสร้างและบันทึกเชิงบรรยายที่เหมาะกับระบบการแพทย์",
        patientEducationTitle: "รายงานให้ความรู้ผู้ป่วย",
        patientEducationDescription:
          "สร้างสื่อความรู้ภาษาง่ายสำหรับผู้ป่วยและครอบครัวเพื่อนำกลับบ้าน",
        launchTitle: "เปิดใช้สำหรับผู้ป่วยพร็อกซี",
        launchLabel: "เปิด Explore ของ {name}",
        patientNameFallback: "ผู้ป่วยพร็อกซี",
        noProxyPatients:
          "สร้างผู้ป่วยพร็อกซีเพื่อปลดล็อกเครื่องมือเหล่านี้ในพื้นที่ทำงานเฉพาะผู้ป่วย",
      },
      activePatients: "ผู้ป่วยที่ใช้งานอยู่",
      secureAccess: "คุณมีการเข้าถึงที่ปลอดภัย",
      pendingInvitations: "คำเชิญที่รอดำเนินการ",
      waitingResponse: "กำลังรอการตอบกลับของคุณ",
      unreadThreads: "เธรดที่ยังไม่ได้อ่าน",
      newMessages: "ข้อความใหม่ที่ต้องตรวจสอบ",
      activePatientsCount: "ผู้ป่วยที่ใช้งานอยู่ ({count})",
      secureAccessDescription: "คุณมีการเข้าถึงที่ปลอดภัยสำหรับผู้ป่วยต่อไปนี้",
      readyToSupport: "พร้อมที่จะสนับสนุน",
      readyToSupportDescription:
        "เมื่อผู้ป่วยยอมรับคำเชิญของคุณให้เข้าร่วมทีมดูแลของพวกเขา พวกเขาจะปรากฏที่นี่",
      pendingInvitationsCount: "คำเชิญที่รอดำเนินการ ({count})",
      acceptInvitations:
        "ยอมรับคำเชิญเหล่านี้เพื่อเริ่มทำงานร่วมกันในการเดินทางด้านสุขภาพของพวกเขา",
      allCaughtUp: "ทันทั้งหมดแล้ว",
      noPendingInvitations: "คุณไม่มีคำเชิญที่รอดำเนินการในขณะนี้",
      relationship: "ความสัมพันธ์:",
      unreadMessages: "ข้อความที่ยังไม่ได้อ่าน",
      upToDate: "เป็นปัจจุบัน",
      joined: "เข้าร่วมแล้ว",
      invited: "ได้รับเชิญ",
      viewMessages: "ดูข้อความ",
      manageAccess: "จัดการการเข้าถึง",
      invitationPending: "คำเชิญรอดำเนินการ",
      reviewInvitation: "ตรวจสอบคำเชิญ",
      justNow: "เมื่อสักครู่",
      priorityInbox: {
        title: "กล่องข้อความลำดับความสำคัญ",
        description: "รายการเร่งด่วนที่ต้องได้รับการดูแลทันที",
        viewAll: "ดูคิวทั้งหมด",
      },
      upcomingTasks: {
        title: "งานที่กำลังจะมาถึง",
        description: "งานที่กำหนดไว้และกำหนดเส้นตายสำหรับผู้ป่วยของคุณ",
        empty: "ไม่มีงานที่กำลังจะมาถึง",
        dueToday: "ครบกำหนดวันนี้",
        overdueLabel: "งานที่เกินกำหนด",
      },
      quickActions: {
        openQueue: "เปิดคิว",
        newMessage: "ข้อความใหม่",
        viewPatients: "ดูผู้ป่วย",
      },

      creditsCard: {
        title: "เครดิต",
        unavailable: "ไม่สามารถใช้เครดิตได้",
        cta: "ซื้อเครดิต",
        analysesRemaining: {
          singular: "การวิเคราะห์ที่เหลือ",
          pluralTemplate: "การวิเคราะห์ที่เหลือ",
        },
        balance: "ยอดคงเหลือ",
        freeTrial: "ทดลองใช้ฟรี",
        used: "ใช้แล้ว",
        freeTrialProgress: "เครดิตฟรีเหลือ {remaining} จาก {total}",
      },
      proxy: {
        sectionTitle: "ผู้ป่วยตัวแทน",
        createButton: "สร้างผู้ป่วยตัวแทน",
        createTitle: "สร้างผู้ป่วยตัวแทน",
        createDescription: "สร้างบัญชีผู้ป่วยที่คุณจัดการในนามของพวกเขา",
        creating: "กำลังสร้าง…",
        nameLabel: "ชื่อ-นามสกุล",
        dateOfBirthLabel: "วันเกิด",
        primaryDiagnosisLabel: "การวินิจฉัยหลัก",
        diagnosisStageLabel: "ระยะของการวินิจฉัย",
        namePlaceholder: "ชื่อ-นามสกุล",
        diagnosisPlaceholder: "เช่น มะเร็งเต้านม",
        stagePlaceholder: "เช่น ระยะที่ II",
        emptyState: "ยังไม่มีผู้ป่วยตัวแทน สร้างขึ้นเพื่อจัดการประวัติผู้ป่วยในนามของพวกเขา",
        managingBanner: "กำลังจัดการในนามของ {patientName}",
        backToOverview: "กลับไปยังภาพรวม",
        deleteConfirm:
          "คุณแน่ใจหรือไม่ว่าต้องการลบผู้ป่วยตัวแทนนี้? ข้อมูลของพวกเขาจะไม่สามารถเข้าถึงได้อีกต่อไป",
        deleteButton: "ลบผู้ป่วยตัวแทน",
        settings: "เปิดแดชบอร์ด",
        settingsTitle: "การตั้งค่าผู้ป่วย",
        maxReached: "คุณมีผู้ป่วยตัวแทนครบจำนวนสูงสุด {max} คนแล้ว",
      },
      recentActivity: "กิจกรรมล่าสุด",
    },
    billing: {
      breadcrumb: "การเรียกเก็บเงิน",
      pageTitle: "การเรียกเก็บเงินและเครดิต",
      pageDescription: "จัดการเครดิตและดูประวัติธุรกรรม",
      stripeProduct: {
        name: "เครดิตการวิเคราะห์",
        descriptionTemplate:
          "เครดิตสำหรับบริการวิเคราะห์ที่ขับเคลื่อนด้วย AI {creditsPerAnalysis} เครดิต = 1 การวิเคราะห์",
      },
      apiErrors: {
        paymentNotConfigured: "ยังไม่ได้ตั้งค่าการประมวลผลการชำระเงิน",
        invalidJsonBody: "เนื้อหา JSON ไม่ถูกต้อง",
        invalidCreditsTemplate:
          "เครดิตต้องเป็นจำนวนเต็มที่มากกว่าหรือเท่ากับ {minCredits}",
        checkoutFailed: "สร้าง checkout ไม่สำเร็จ",
      },
      balance: {
        title: "ยอดเครดิต",
        subtitle: "ใช้เครดิตเพื่อเรียกใช้การวิเคราะห์ด้วย AI",
        availableLabel: "เครดิตที่ใช้ได้",
        readyToUseTemplate: {
          singular: "มีเครดิตพร้อมใช้ 1 เครดิต",
          pluralTemplate: "มีเครดิตพร้อมใช้ {count} เครดิต",
        },
        reservedSuffixTemplate: " และ {count} เครดิตถูกกันไว้สำหรับงานที่กำลังดำเนินอยู่",
        freeTrialRunsTemplate: {
          singular: "ทดลองใช้ฟรีเหลือ 1 ครั้ง",
          pluralTemplate: "ทดลองใช้ฟรีเหลือ {count} ครั้ง",
        },
        freeTrialCreditsTemplate: {
          singular: "เครดิตทดลองใช้ฟรี 1 เครดิต ใช้ได้",
          pluralTemplate: "เครดิตทดลองใช้ฟรี {count} เครดิต ใช้ได้",
        },
        lifetimePurchased: "ซื้อทั้งหมด",
        lifetimeUsed: "ใช้ทั้งหมด",
        purchaseCta: "ซื้อเครดิต",
        compactLabel: {
          singular: "1 เครดิต",
          pluralTemplate: "{count} เครดิต",
        },
        freeTrialBadge: {
          singular: "ฟรี 1 ครั้ง",
          pluralTemplate: "ฟรี {count} ครั้ง",
        },
        creditDeductedToastTitle: "ใช้เครดิตแล้ว",
        creditDeductedToastMessage: {
          singular: "หัก 1 เครดิตแล้ว",
          pluralTemplate: "หัก {count} เครดิตแล้ว",
        },
      },
      paymentRequired: {
        titles: {
          expired: "หมดช่วงทดลองใช้ฟรี",
          insufficient: "ต้องใช้เครดิต",
        },
        descriptions: {
          expired: "คุณใช้เครดิตทดลองใช้ฟรีหมดแล้ว ซื้อเครดิตเพื่อใช้งาน {serviceName} ต่อ",
          insufficient:
            "คุณมีเครดิตไม่เพียงพอสำหรับ {serviceName} การวิเคราะห์แต่ละครั้งใช้ {credits} เครดิต",
        },
        serviceNameFallback: "บริการนี้",
        balanceLabel: {
          singular: "มีเครดิต 1 เครดิต ใช้ได้",
          pluralTemplate: "มีเครดิต {count} เครดิต ใช้ได้",
        },
        freeTrialRunsLabel: {
          singular: "เหลือฟรี 1 ครั้ง",
          pluralTemplate: "เหลือฟรี {count} ครั้ง",
        },
        freeTrialCreditsLabel: {
          singular: "1 เครดิตทดลองใช้ฟรี",
          pluralTemplate: "{count} เครดิตทดลองใช้ฟรี",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "ซื้อเครดิต",
          viewBilling: "ดูการเรียกเก็บเงิน",
        },
        banner: {
          title: "ต้องใช้เครดิตเพื่อเรียกใช้การวิเคราะห์",
          purchase: "ซื้อ",
        },
      },
      purchaseDialog: {
        title: "ซื้อเครดิต",
        descriptionTemplate:
          "{creditsPerAnalysis} เครดิต = 1 การวิเคราะห์ ราคา $" +
          "{pricePerCredit} ต่อเครดิต ($" +
          "{pricePerAnalysis} ต่อการวิเคราะห์).",
        quickSelectLabel: "เลือกแบบเร็ว",
        popularBadge: "ยอดนิยม",
        analysisCount: {
          singular: "1 การวิเคราะห์",
          pluralTemplate: "{count} การวิเคราะห์",
        },
        customAmountLabel: "หรือกรอกจำนวนเอง",
        customAmountPlaceholder: "ขั้นต่ำ {minCredits} เครดิต",
        customAmountError: "จำนวนซื้อขั้นต่ำคือ {minCredits} เครดิต (1 การวิเคราะห์)",
        summaryLabel: "{count} เครดิต",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "ซื้อ {credits} เครดิต ราคา $" + "{price}",
          processing: "กำลังประมวลผล…",
        },
        stripeNote: "ชำระเงินอย่างปลอดภัยด้วย Stripe",
      },
      pricing: {
        title: "ราคา",
        description: "ราคาที่ชัดเจนและโปร่งใสสำหรับบริการ AI",
        perCredit: "ต่อเครดิต",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} เครดิต = 1 การวิเคราะห์ ($" +
          "{pricePerAnalysis} ต่อการวิเคราะห์)",
        bullets: {
          cached: "การดูผลลัพธ์ที่แคชไว้ฟรีเสมอ",
          refund: "คืนเงินเต็มจำนวนหากการวิเคราะห์ล้มเหลว",
          neverExpire: "เครดิตไม่มีวันหมดอายุ",
        },
        purchaseCta: "ซื้อเครดิต",
      },
      transactions: {
        title: "ประวัติธุรกรรม",
        description: "ธุรกรรมเครดิตล่าสุดของคุณ",
        empty: "ยังไม่มีธุรกรรม",
        headers: {
          date: "วันที่",
          type: "ประเภท",
          service: "บริการ",
          description: "รายละเอียด",
          amount: "จำนวน",
        },
        badgeLabels: {
          purchase: "ซื้อ",
          usage: "ใช้",
          freeTrial: "ทดลองใช้ฟรี",
          refund: "คืนเงิน",
          reservation: "กันไว้",
          release: "ปล่อย",
        },
        serviceLabels: {
          guideline_analysis: "วิเคราะห์การตีความแนวทาง",
          guideline_recommendation: "แนะนำการตีความแนวทาง",
          second_opinion: "ความเห็นที่สอง",
          deep_search: "การค้นหาลึก",
          trial_matcher: "จับคู่การทดลองทางคลินิก",
          molecular_tumor_board: "การตีความพยาธิวิทยาระดับโมเลกุล",
          fallback: "{service}",
          document_ingestion: "อัปโหลดและประมวลผลเอกสาร",
        },
      },
    },
    documents: {
      title: "ศูนย์เอกสาร",
      breadcrumb: "เอกสาร",
      pageTitle: "ศูนย์รวมเอกสารของคุณ",
      pageDescription:
        "พื้นที่จัดเก็บและรวบรวมบันทึกสุขภาพทั้งหมด ติดตามสถานะและดูข้อมูลเชิงลึกจาก AI ได้ทันทีที่มีการประมวลผล",
      mobileSummary: {
        text: "อัปโหลดและจัดระเบียบเวชระเบียนของคุณด้วยสรุป AI แบบรวดเร็ว",
        nextStep: "อัปโหลดเอกสาร",
      },
      untitledDocument: "เอกสารไม่มีชื่อ",
      upload: {
        dragDrop: "ลากไฟล์มาวางที่นี่ หรือ ",
        browse: "เลือกไฟล์",
        acceptsTemplate: "รองรับ PDF, JPEG, PNG · ขนาดสูงสุด {size}MB ต่อไฟล์",
        modes: {
          single: "เอกสารเดียว",
          multipage: "รายงานหลายหน้า",
        },
        recoveredReport: {
          title: "รายงานหลายหน้า",
          description: "เพิ่มรูปถ่ายหน้าตามลำดับ",
          addPages: "เพิ่มหน้า",
          upload: "อัปโหลดรายงานที่กู้คืน",
          pageLabelTemplate: "หน้า {page}",
          removePage: "ลบหน้า",
          moveEarlier: "ย้ายขึ้นก่อนหน้า",
          moveLater: "ย้ายลงถัดไป",
          minPagesMessage: "เพิ่มอย่างน้อย 2 หน้า",
          maxPagesMessage: "สูงสุด 15 หน้าต่อรายงานที่กู้คืน",
          successTemplate: "อัปโหลด {file} เป็นรายงานที่กู้คืนหนึ่งฉบับแล้ว",
        },
        features: {
          triage: {
            title: "ระบบคัดแยกอัจฉริยะ",
            description: "เอกสารจะเข้าสู่กระบวนการวิเคราะห์ด้วย AI ทันทีหลังจากอัปโหลด",
          },
          storage: {
            title: "จัดเก็บอย่างปลอดภัย",
            description:
              "ไฟล์จัดเก็บใน bucket ของ Cloudflare ที่กำหนดค่าไว้ การประมวลผล AI แบบเลือกใช้จะใช้ผู้ให้บริการที่เปิดเผยไว้ต่อเมื่อเปิดใช้อย่างชัดเจนเท่านั้น",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} ไม่ใช่ประเภทไฟล์ที่รองรับ",
          tooLargeTemplate: "{file} มีขนาดเกิน {size}MB",
          successTemplate: "อัปโหลด {file} เรียบร้อยแล้ว",
          unexpectedResponse: "เซิร์ฟเวอร์ตอบกลับไม่ตรงตามที่คาดไว้",
          unsupportedFileSignature: "ลายเซ็นไฟล์ไม่รองรับ",
          signatureNotRecognised:
            "ไม่รู้จักลายเซ็นไฟล์ โปรดอัปโหลดไฟล์ PDF, JPEG หรือ PNG",
          mimeMismatchWarningTemplate:
            "ตรวจพบเนื้อหา {detectedMime} แม้ว่าไฟล์จะระบุเป็น {declaredMime}",
          uploadFailed: "การอัปโหลดล้มเหลว โปรดลองใหม่อีกครั้ง",
          uploadQueuedForRetry:
            "อัปโหลดเอกสารแล้ว แต่ยังไม่สามารถเริ่มประมวลผลได้ เราจะลองใหม่โดยอัตโนมัติ",
          unreachable: "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้",
          documentFileRequired: "ต้องระบุไฟล์เอกสาร",
          onlyPatientsCanUploadDocuments: "เฉพาะผู้ป่วยเท่านั้นที่สามารถอัปโหลดเอกสารได้",
          processingStarted: "อัปโหลดเอกสารแล้ว เริ่มการประมวลผลแล้ว",
          duplicate: {
            alreadyUploadedToast: "ไฟล์นี้ถูกอัปโหลดแล้ว",
            alreadyUploadedInline: "อัปโหลดแล้ว",
            viewDocument: "ดูเอกสาร",
          },
          paymentRequiredToast: "เพิ่มเครดิตเพื่ออัปโหลดและประมวลผลเอกสาร",
        },
      },
      detail: {
        metaTitle: "เอกสาร",
        metaTitleDocument: "เอกสาร",
        breadcrumb: "เอกสาร",
        breadcrumbDocument: "รายละเอียดเอกสาร",
        backToDocuments: "กลับไปหน้ารวมเอกสาร",
        document: "เอกสาร",
        documentDetail: "รายละเอียดเอกสาร",
        uploaded: "อัปโหลดเมื่อ",
        source: "แหล่งที่มา",
        notSummarized: "เอกสารนี้ยังไม่มีสรุป ลองนำเข้าใหม่อีกครั้งเพื่อสร้างสรุปแบบเข้าใจง่าย",
        tokensProcessed: "ประมวลผลไปแล้ว {count} โทเค็น",
        highlightedFindings: "ประเด็นสำคัญที่พบ",
        fullText: "เนื้อหาเต็ม",
        clinicalNotes: "บันทึกทางการแพทย์",
        original: "ต้นฉบับ",
        inlineViewer: "ดูเอกสาร",
        structuredTextNotAvailable:
          "ยังไม่มีข้อมูลแบบโครงสร้างสำหรับเอกสารนี้ ลองนำเข้าใหม่หลังจากกระบวนการ OCR เสร็จสิ้น",
        reviewTab: "ตรวจสอบ",
        reviewInstructions:
          "แก้ไขสรุป Markdown ด้านล่าง การเปลี่ยนแปลงจะไปแทนที่ผลลัพธ์จาก AI ในแท็บเนื้อหาเต็ม",
        reviewPlaceholder: "เพิ่ม Markdown ที่จัดรูปแบบแล้วเพื่อให้ผู้ป่วยและผู้ช่วยอ่านได้ง่าย",
        tabs: {
          fullText: "เนื้อหาเต็ม",
          original: "ต้นฉบับ",
          review: "ตรวจสอบ",
        },
        validation: {
          addMarkdownBeforeSave: "เพิ่มเนื้อหา Markdown ก่อนบันทึก",
          addMarkdownBeforeReview:
            "เพิ่มเนื้อหา Markdown ก่อนทำเครื่องหมายว่าตรวจสอบแล้ว",
        },
        updatedTemplate: "อัปเดตเมื่อ {relative}",
        actionMessages: {
          missingDocumentReference: "ไม่มีการอ้างอิงเอกสาร",
          retryQueued: "จัดคิวลองใหม่แล้ว",
          invalidPriority: "ความสำคัญไม่ถูกต้อง",
          priorityUpdatedTemplate: "อัปเดตความสำคัญเป็น {priority} แล้ว",
          priorityAlreadySetTemplate:
            "เอกสารถูกตั้งเป็นลำดับความสำคัญ {priority} อยู่แล้ว",
          noteRequired: "ต้องระบุโน้ต",
          annotationAdded: "เพิ่มโน้ตแล้ว",
          invalidAnnotationPayload: "ข้อมูลคำอธิบายประกอบไม่ถูกต้อง",
          unsupportedAction: "การกระทำที่ไม่รองรับ",
          requestFailed: "คำขอล้มเหลว โปรดลองอีกครั้ง",
          onlyPatientsCanManageDocuments: "เฉพาะผู้ป่วยเท่านั้นที่สามารถจัดการเอกสารได้",
          documentDetailsUpdated: "อัปเดตรายละเอียดเอกสารแล้ว",
          documentRemoved: "ลบเอกสารแล้ว",
          onlyPatientsCanEditDocuments: "เฉพาะผู้ป่วยเท่านั้นที่สามารถแก้ไขเอกสารได้",
          markdownContentRequired: "ต้องระบุเนื้อหา Markdown",
          documentMarkdownUpdated: "อัปเดต Markdown ของเอกสารแล้ว",
          onlyPatientsCanReprocessDocuments:
            "เฉพาะผู้ป่วยเท่านั้นที่สามารถประมวลผลเอกสารใหม่ได้",
          documentReprocessingRequested: "ส่งคำขอประมวลผลเอกสารใหม่แล้ว",
          documentNotFound: "ไม่พบเอกสาร",
          documentDataUnavailable: "ไม่มีข้อมูลเอกสาร",
          documentQueueNotConfigured: "ยังไม่ได้ตั้งค่าคิวเอกสาร โปรดติดต่อฝ่ายสนับสนุน",
          documentTypeCannotBeReprocessedAutomatically:
            "เอกสารประเภทนี้ไม่สามารถประมวลผลซ้ำโดยอัตโนมัติได้",
          noMetadataChangesDetected: "ไม่พบการเปลี่ยนแปลงข้อมูลเมตา",
          documentNotProcessedYet:
            "เอกสารยังไม่ได้รับการประมวลผล โปรดลองอีกครั้งภายหลัง",
          structuredDataUpdateFailed:
            "บันทึก Markdown ของคุณแล้ว แต่ไม่สามารถอัปเดตข้อมูลแบบมีโครงสร้างได้ โปรดลองอีกครั้ง",
          unsupportedExportFormat: "รูปแบบการส่งออกที่ไม่รองรับ",
        },
        status: {
          saving: "กำลังบันทึก…",
          notReviewed: "ยังไม่ตรวจสอบ",
          reviewedTemplate: "ตรวจสอบแล้ว {relative}{reviewer}",
          reviewedByCareTeam: " · ตรวจสอบแล้วโดยทีมดูแล",
        },
        processing: {
          completed: "เสร็จสมบูรณ์",
          failed: "ล้มเหลว",
          canceled: "ยกเลิกแล้ว",
          manualReview: "ตรวจสอบด้วยตนเอง",
          queued: "อยู่ในคิว",
          steps: {
            contentIngestion: "นำเข้าข้อมูล…",
            geminiExtraction: "ดึงข้อมูลด้วย AI…",
            structuredExtraction: "ดึงข้อมูลแบบโครงสร้าง…",
            entityPersistence: "บันทึกเอนทิตี…",
            processing: "กำลังประมวลผล…",
          },
        },
        markAsReviewed: "ทำเครื่องหมายว่าตรวจสอบแล้ว",
        reviewOptionalLabel: "ขั้นตอนทางเลือก",
        notReviewedYet: "ยังไม่ได้ตรวจสอบ",
        reviewStatusNotReviewed: "ยังไม่ตรวจสอบ",
        reviewedByCareTeam: "ตรวจสอบแล้วโดยทีมดูแล",
        reprocessWithGemini: "ประมวลผลใหม่ด้วย AI",
        reprocessing: "กำลังประมวลผลใหม่…",
        extractionDetails: "รายละเอียดการดึงข้อมูล",
        extractionModelLabel: "โมเดล",
        extractionLatencyLabel: "เวลาที่ใช้",
        extractionFileSizeLabel: "ขนาดไฟล์",
        extractionStrategyLabel: "วิธีการ",
        extractionReviewedLabel: "สถานะการตรวจสอบ",
        manualReviewLabel: "ตรวจสอบด้วยตนเอง",
        geminiPdfLabel: "AI PDF",
        geminiImageLabel: "AI Image",
        downloadOriginal: "ดาวน์โหลดต้นฉบับ",
        addNotePlaceholder: "เพิ่มบันทึกหรือข้อสังเกต…",
        contextOptional: "บริบท (ไม่บังคับ)",
        useSelectedText: "ใช้ข้อความที่เลือก",
        pasteExcerptPlaceholder:
          "วางข้อความที่คัดลอกมา หรือให้ Polaris ช่วยจับใจความสำคัญ",
        maxCharacters: "สูงสุด 500 ตัวอักษร การเลือกจะถูกบันทึกไว้พร้อมกับโน้ตของคุณ",
        saving: "กำลังบันทึก…",
        saveNote: "บันทึกโน้ต",
        notesAndHighlights: "บันทึกและไฮไลท์",
        noAnnotations:
          "ยังไม่มีบันทึกช่วยจำ จดบันทึกประเด็นสำคัญหรือคำถามเพื่อไว้ปรึกษากับทีมดูแลของคุณ",
        added: "เพิ่มเมื่อ",
        documentMetadata: "ข้อมูลจำเพาะของเอกสาร",
        operationalDetails: "รายละเอียดการดำเนินงาน",
        priority: "ลำดับความสำคัญ",
        version: "v{version}",
        uploadedLabel: "อัปโหลดเมื่อ",
        checksum: "เช็กซัม",
        lastUpdate: "อัปเดตล่าสุด",
        archived: "เก็บถาวรแล้ว",
        downloadOriginalButton: "ดาวน์โหลดไฟล์ต้นฉบับ",
        openInNewTab: "เปิดในแท็บใหม่",
        documentDetails: "รายละเอียดเอกสาร",
        titleLabel: "ชื่อเอกสาร",
        titlePlaceholder: "เช่น ผลตรวจ MRI",
        documentTypeLabel: "ประเภทเอกสาร",
        documentTypePlaceholder: "ผลแล็บ, ภาพถ่ายรังสี, ใบส่งตัว…",
        saveChanges: "บันทึกการเปลี่ยนแปลง",
        retryIngestion: "ลองนำเข้าใหม่",
        jobStatus: {
          completed: "เสร็จสมบูรณ์",
          failed: "ล้มเหลว",
          canceled: "ยกเลิกแล้ว",
          needsManualReview: "รอการตรวจสอบ",
          queued: "อยู่ในคิว",
          processing: "กำลังประมวลผล…",
          contentIngestion: "กำลังนำเข้าเนื้อหา…",
          geminiExtraction: "กำลังวิเคราะห์ด้วย AI…",
          structuredExtraction: "กำลังดึงข้อมูลโครงสร้าง…",
          entityPersistence: "กำลังบันทึกข้อมูล…",
        },
        requeuing: "กำลังจัดคิวใหม่…",
        retryIngestionDescription:
          "ส่งเอกสารนี้กลับเข้าสู่คิวการนำเข้าอีกครั้ง ใช้เมื่อการประมวลผลติดขัดหรือล้มเหลว",
        returnToStandardPriority: "กลับสู่ความสำคัญระดับปกติ",
        escalateToHighPriority: "ปรับเป็นความสำคัญระดับสูง",
        standardPriorityDescription: "ความสำคัญระดับปกติจะส่งเอกสารเข้าสู่คิวแบบทั่วไป",
        highPriorityDescription: "ความสำคัญระดับสูงจะย้ายเอกสารไปอยู่คิวเร่งด่วน",
        updating: "กำลังอัปเดต…",
        dangerZone: "พื้นที่อันตราย",
        dangerZoneDescription:
          "การลบจะทำให้เอกสารนี้และข้อมูลเชิงลึกที่เกี่ยวข้องหายไปถาวร",
        deleteDocument: "ลบเอกสาร",
        deleteDocumentTitle: "ยืนยันการลบเอกสาร?",
        deleteDocumentDescription:
          "การดำเนินการนี้ไม่สามารถเรียกคืนได้ ไฟล์ต้นฉบับ บันทึกช่วยจำ และข้อมูลเชิงลึกจาก AI จะถูกลบทั้งหมด",
        cancel: "ยกเลิก",
        delete: "ลบ",
        deleting: "กำลังลบ…",
        aiInsight: "ข้อมูลเชิงลึกจาก AI",
        summariesGenerated: "สรุปเนื้อหาจากเอกสารฉบับสมบูรณ์",
        notProcessed: "เอกสารนี้ยังไม่ได้รับการประมวลผลโดยผู้ช่วย",
        tokensProcessedLabel: "โทเค็นที่ประมวลผล: {count}",
        processingHistory: "ประวัติการประมวลผล",
        queueAttempts: "จำนวนครั้งที่พยายาม และข้อมูลข้อผิดพลาด",
        noJobs: "ยังไม่มีประวัติการทำงานสำหรับเอกสารนี้",
        queued: "อยู่ในคิว",
        statusLabel: "สถานะ",
        attempts: "ความพยายาม",
        completed: "เสร็จสมบูรณ์",
        error: "ข้อผิดพลาด",
        extractedEntities: "ข้อมูลสำคัญที่ดึงมาได้",
        structuredValues: "ค่าข้อมูลเชิงโครงสร้างที่บันทึกได้จากการวิเคราะห์",
        noEntities: "ไม่พบข้อมูลเชิงโครงสร้าง",
        type: "ประเภท",
        value: "ค่า",
        confidence: "ความมั่นใจ",
        revisionHistory: "ประวัติการแก้ไข",
        loggedActions: "บันทึกการดำเนินการและการเปลี่ยนแปลงเวอร์ชัน",
        exportAudit: "ส่งออกประวัติ (CSV)",
        noRevisions: "ยังไม่มีประวัติการแก้ไข",
      },
      list: {
        error: {
          title: "เกิดข้อผิดพลาดในการโหลดเอกสาร",
          retryLabel: "ลองใหม่อีกครั้ง",
        },
        filters: {
          all: "ทั้งหมด",
          pending: "รอดำเนินการ",
          processing: "กำลังประมวลผล",
          manual_review: "รอการตรวจสอบ",
          ready: "พร้อมใช้งาน",
          failed: "ล้มเหลว",
          archived: "เก็บถาวร",
        },
        table: {
          document: "เอกสาร",
          status: "สถานะ",
          priority: "ความสำคัญ",
          uploaded: "วันที่อัปโหลด",
          documentDate: "วันที่",
          documentDateMissing: "ตั้งค่าวันที่",
          documentDateTooltip: "คลิกเพื่อแก้ไขวันที่เอกสาร",
          documentDateUpdated: "อัปเดตวันที่เอกสารแล้ว",
          queueStatus: "สถานะคิว",
          summary: "สรุป",
          viewSummaryAriaTemplate: "ดูสรุปสำหรับ {title}",
          aiStatus: "สถานะ AI",
          queueStatusNoJobs: "ไม่มีงานที่รอดำเนินการ",
          queueStatusWaitingTemplate: "รอการวิเคราะห์ตั้งแต่ {time}",
          queueStatusNotAvailable: "ไม่มีข้อมูล",
          summaryAwaiting: "กำลังรอสรุปจาก AI…",
          aiInsight: "ข้อมูลเชิงลึกจาก AI",
          documentUntitled: "เอกสารไม่มีชื่อ",
          documentUnknownType: "ไม่ระบุประเภท",
          mobileViewDetails: "ดูรายละเอียด",
          mobileDownload: "ดาวน์โหลด",
          mobileShowingTemplate: "กำลังแสดง {count} เอกสาร",
        },
        empty: {
          message: "ไม่พบเอกสารที่ตรงกับเงื่อนไข ลองปรับเปลี่ยนตัวกรองดูนะครับ/คะ",
        },
        recoveredReport: {
          pageCountTemplate: "กู้คืนแล้ว {count} หน้า",
        },
        rowActions: {
          ariaLabel: "เมนูจัดการเอกสาร",
          viewDetails: "ดูรายละเอียด",
          downloadOriginal: "ดาวน์โหลดต้นฉบับ",
          delete: "ลบเอกสาร",
          confirmTitle: "ยืนยันการลบเอกสาร?",
          confirmDescription:
            "การลบเอกสารจะทำให้ข้อมูลทั้งหมดที่เกี่ยวข้อง (เช่น เหตุการณ์ในไทม์ไลน์, ตัวชี้วัด, ข้อมูลจาก AI) ถูกลบถาวรและไม่สามารถกู้คืนได้",
          confirmCancel: "ยกเลิก",
          confirmDelete: "ยืนยันการลบ",
          confirmDeleting: "กำลังลบ…",
          toastDeleted: "ลบเอกสารเรียบร้อยแล้ว",
        },
        actions: {
          loadMore: "โหลดเอกสารเพิ่มเติม",
          loadingMore: "กำลังโหลด…",
        },
      },
    },
    assistant: {
      metaTitle: "พื้นที่ทำงานผู้ช่วย",
      threadFallbackTitle: "การสนทนาไม่มีชื่อ",
      sessionFromTemplate: "เซสชันเมื่อ {started}",
      actions: {
        missingSessionId: "รหัสเซสชันหายไป",
        unsupportedAction: "การกระทำที่ไม่รองรับ",
      },
      apiErrors: {
        invalidRequestBody: "เนื้อหาคำขอไม่ถูกต้อง",
        missingMessages: "ไม่มีข้อความ",
        missingSessionId: "ไม่มีรหัสเซสชัน",
        sessionNotFoundOrArchived: "ไม่พบเซสชันหรือถูกเก็บถาวรแล้ว",
        emptyPrompt: "พรอมป์ว่าง",
        failedToProcessRequest: "ประมวลผลคำขอแชทไม่สำเร็จ",
      },
      breadcrumb: "ผู้ช่วย",
      heroTitle: "พื้นที่ผู้ช่วยส่วนตัว AI",
      heroDescription:
        "สานต่อบทสนทนา ถามคำถามด่วน และรับคำตอบแบบเรียลไทม์จาก AI ที่เข้าใจบริบทสุขภาพของคุณอย่างแท้จริง",
      sidebar: {
        title: "ประวัติการสนทนา",
        description: "กลับไปดูบทสนทนาเก่า หรือเริ่มเรื่องใหม่ได้ทุกเมื่อ",
        newChatAria: "เริ่มแชทใหม่",
        empty: "ยังไม่มีการสนทนา เริ่มแชทใหม่เพื่อพูดคุยกับผู้ช่วย AI ของคุณได้เลย",
      },
      header: {
        newConversation: "การสนทนาใหม่",
        updatedAgo: "อัปเดตเมื่อ {distance}",
        readyFirstMessage: "พร้อมสำหรับข้อความแรกของคุณแล้ว",
        messagesCount: "{count} ข้อความ",
      },
      input: {
        placeholder: "ลองให้ผู้ช่วยสรุปข้อมูล วางแผนขั้นตอนถัดไป หรือช่วยติดตามเรื่องที่คุณกังวล…",
      },
      toasts: {
        sendFailed: "ส่งข้อความไม่สำเร็จ โปรดลองใหม่อีกครั้ง",
        selectConversation: "กรุณาเลือกการสนทนาก่อนส่งข้อความ",
        waitStreaming: "กรุณารอให้ผู้ช่วยตอบกลับข้อความปัจจุบันให้เสร็จก่อน",
      },
      stats: {
        online: "พร้อมให้ความช่วยเหลือ",
        idle: "รอคำสั่ง",
        prompts: "คำถาม",
        responses: "คำตอบ",
        thisWeek: "สัปดาห์นี้",
        flagged: "แจ้งเตือน",
        biomarkers: "ตัวชี้วัด",
        latestDoc: "เอกสารล่าสุด:",
        untitled: "ไม่มีชื่อ",
        nextEvent: "นัดถัดไป:",
        onDate: "วันที่",
      },
      empty: {
        title: "เริ่มการสนทนา",
        description:
          "ถามเกี่ยวกับเอกสารสุขภาพของคุณ เตรียมตัวก่อนพบแพทย์ หรือขอให้ช่วยสรุปข้อมูลเพื่อแชร์กับทีมผู้ดูแล ผู้ช่วย AI พร้อมดูแลคุณในทุกขั้นตอน",
        features: {
          documentAnalysis: "วิเคราะห์เอกสาร",
          visitPreparation: "เตรียมตัวก่อนพบแพทย์",
          healthSummaries: "สรุปภาพรวมสุขภาพ",
          biomarkerInsights: "วิเคราะห์ตัวชี้วัดทางชีวภาพ",
        },
      },
    },
    messages: {
      breadcrumb: "ข้อความ",
      pageTitle: "ข้อความปลอดภัย",
      pageDescriptionPatient: "พื้นที่สื่อสารกับทีมผู้ดูแลของคุณอย่างปลอดภัย",
      pageDescriptionCaregiver: "พื้นที่สื่อสารกับผู้ป่วยของคุณอย่างปลอดภัย",
      threadsTitle: "การสนทนา",
      tabs: {
        all: "ทั้งหมด",
        archived: "เก็บถาวร",
      },
      search: {
        placeholder: "ค้นหาการสนทนา…",
        noMatches: "ไม่พบข้อมูลที่ตรงกัน",
        noConversations: "ยังไม่มีการสนทนา",
      },
      dateSeparator: {
        today: "วันนี้",
        yesterday: "เมื่อวาน",
      },
      newMessagesDivider: "ข้อความใหม่",
      actions: {
        copy: "คัดลอกข้อความ",
        delete: "ลบข้อความ",
        deleteConfirm: "คุณแน่ใจหรือไม่ว่าต้องการลบข้อความนี้?",
        messageActions: "การดำเนินการข้อความ",
      },
      dropdown: {
        viewProfile: "ดูโปรไฟล์",
        archiveThread: "เก็บถาวรการสนทนา",
        blockUser: "บล็อกผู้ใช้",
      },
      archive: {
        button: "เก็บถาวร",
        unarchive: "ยกเลิกเก็บถาวร",
        showArchived: "แสดงที่เก็บถาวร",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "ใกล้ถึงขีดจำกัดตัวอักษร",
        attachFile: "แนบไฟล์",
        attachFileComingSoon: "แนบไฟล์ (เร็วๆ นี้)",
      },
      emptyThreads: {
        title: "ยังไม่มีการสนทนา",
        descriptionPatient: "เริ่มต้นง่าย ๆ ด้วยการเชิญทีมผู้ดูแลเข้ามาร่วมดูแลคุณ",
        descriptionCaregiver: "รอการตอบรับคำเชิญจากผู้ป่วยเพื่อเข้าร่วมทีมผู้ดูแล",
      },
      selectThread: {
        title: "เลือกการสนทนา",
        description: "เลือกการสนทนาจากรายการเพื่อดูข้อความ",
      },
      threadItem: {
        noMessages: "ยังไม่มีข้อความ",
      },
      threadEmptyState: {
        title: "เริ่มการสนทนา",
        description: "ส่งข้อความแรกเพื่อเริ่มต้น",
      },
      input: {
        label: "พิมพ์ข้อความของคุณ",
        placeholder: "พิมพ์ข้อความ… (กด Cmd/Ctrl + Enter เพื่อส่ง)",
        shortcutHint: "กด Cmd/Ctrl + Enter เพื่อส่ง",
        sendAria: "ส่งข้อความ",
      },
      toasts: {
        sent: "ส่งข้อความแล้ว",
        sentLive: "ส่งข้อความสำเร็จ",
        sendFailed: "ไม่สามารถส่งข้อความได้",
        deleted: "ลบข้อความแล้ว",
        archived: "เก็บถาวรการสนทนาแล้ว",
        unarchived: "ยกเลิกเก็บถาวรการสนทนาแล้ว",
        copied: "คัดลอกข้อความแล้ว",
      },
      apiErrors: {
        failedToGetThread: "ดึงเธรดไม่สำเร็จ",
        failedToGetMessages: "ดึงข้อความไม่สำเร็จ",
        failedToGetThreads: "ดึงรายการเธรดไม่สำเร็จ",
        threadIdAndContentRequired: "ต้องระบุรหัสเธรดและเนื้อหา",
        contentRequired: "ข้อความต้องไม่ว่างเปล่า",
        contentTooLong: "ข้อความยาวเกินไป (สูงสุด 10,000 ตัวอักษร)",
        threadIdRequired: "ต้องระบุรหัสเธรด",
        messageIdRequired: "ต้องระบุรหัสข้อความ",
        invalidAction: "การกระทำไม่ถูกต้อง",
        failedToSendMessage: "ส่งข้อความไม่สำเร็จ",
        failedToMarkRead: "ทำเครื่องหมายว่าอ่านแล้วไม่สำเร็จ",
        failedToArchiveThread: "เก็บเธรดถาวรไม่สำเร็จ",
        failedToDeleteMessage: "ลบข้อความไม่สำเร็จ",
      },
      statusLabels: {
        sending: "กำลังส่ง",
        sent: "ส่งแล้ว",
        delivered: "ส่งถึงแล้ว",
        read: "อ่านแล้ว",
      },
      statusAriaTemplate: "ข้อความ {status}",
    },
    caregivers: {
      metaTitle: "ทีมผู้ดูแลของฉัน",
      breadcrumb: "ทีมผู้ดูแล",
      patientNameFallback: "ผู้ป่วย",
      actions: {
        inviteErrorRole: "เฉพาะผู้ป่วยเท่านั้นที่สามารถเชิญสมาชิกทีมผู้ดูแลได้",
        emailRequired: "จำเป็นต้องระบุอีเมล",
        maxInvitesError:
          "คุณมีคำเชิญที่รอดำเนินการครบจำนวนสูงสุดแล้ว (10 รายการ) โปรดรอให้คำเชิญที่มีอยู่ได้รับการยอมรับ หรือยกเลิกก่อนที่จะส่งเพิ่ม",
        inviteErrorGeneric: "ไม่สามารถส่งคำเชิญได้",
        invalidRequest: "คำขอไม่ถูกต้อง",
        updateError: "ไม่สามารถอัปเดตสิทธิ์ของทีมผู้ดูแลได้",
        revokeError: "ไม่สามารถเพิกถอนการเข้าถึงได้",
        respondErrorRole: "เฉพาะผู้ป่วยเท่านั้นที่สามารถจัดการคำขอการเข้าถึงได้",
        respondErrorGeneric: "ไม่สามารถอัปเดตคำขอการเข้าถึงนี้ได้",
        resendErrorRole: "เฉพาะผู้ป่วยเท่านั้นที่สามารถส่งคำเชิญใหม่ได้",
        resendErrorGeneric: "ไม่สามารถส่งคำเชิญใหม่ได้",
        unsupportedAction: "การดำเนินการที่ไม่รองรับ",
        successInvite: "ส่งคำเชิญแล้ว",
        successAccessRevoked: "เพิกถอนการเข้าถึงแล้ว",
        successPermissionsUpdated: "อัปเดตสิทธิ์ของทีมผู้ดูแลแล้ว",
        successRequestUpdated: "อัปเดตคำขอการเข้าถึงแล้ว",
        successResend: "ส่งคำเชิญใหม่สำเร็จแล้ว",
        newRequestToast: "ได้รับคำขอจัดการการเข้าถึง",
        newRequestDesc: "ตรวจสอบและตอบกลับด้านล่าง",
      },
      apiErrors: {
        acceptRoleRequired: "เฉพาะสมาชิกทีมผู้ดูแลเท่านั้นที่สามารถยอมรับคำเชิญได้",
        relationshipIdRequired: "ต้องระบุรหัสความสัมพันธ์",
        acceptFailed: "ยอมรับคำเชิญไม่สำเร็จ",
        revokeFailed: "เพิกถอนการเข้าถึงไม่สำเร็จ",
      },
      pageTitle: "ทีมผู้ดูแลของฉัน",
      pageDescriptionTemplate:
        "{name} คุณสามารถเชิญครอบครัวหรือเพื่อนให้เข้าถึงข้อมูลสุขภาพของคุณอย่างปลอดภัย โดยคุณเป็นผู้กำหนดว่าใครจะเห็นข้อมูลใด และสามารถยกเลิกสิทธิ์ได้ตลอดเวลา",
      invite: {
        title: "เชิญทีมผู้ดูแล",
        description: "ส่งคำเชิญทางอีเมล ผู้รับต้องสร้างบัญชีหรือเข้าสู่ระบบเพื่อยืนยันตัวตน",
        form: {
          emailLabel: "อีเมล",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "ความสัมพันธ์ (ระบุหรือไม่ก็ได้)",
          relationshipPlaceholder: "เช่น แม่, คู่ชีวิต, เพื่อนสนิท",
          sendButton: "ส่งคำเชิญ",
        },
        validation: {
          alreadyInvited: "บุคคลนี้มีคำเชิญที่รอดำเนินการอยู่แล้ว",
          alreadyMember: "บุคคลนี้เป็นส่วนหนึ่งของทีมผู้ดูแลของคุณอยู่แล้ว",
        },
      },
      empty: {
        title: "ยังไม่มีสมาชิกทีมผู้ดูแล",
        description: "เชิญคนที่คุณไว้ใจให้ช่วยติดตามและแบ่งปันข้อมูลสุขภาพอย่างปลอดภัย",
      },
      active: {
        title: "ทีมผู้ดูแลที่ใช้งานอยู่ ({count})",
        description: "สมาชิกเหล่านี้ยอมรับคำเชิญแล้วและสามารถเข้าถึงข้อมูลของคุณได้",
      },
      pending: {
        title: "คำเชิญที่รอการตอบรับ ({count})",
        description: "กำลังรอให้สมาชิกทีมผู้ดูแลตอบรับคำเชิญ",
      },
      revoked: {
        title: "การเข้าถึงที่ถูกยกเลิก ({count})",
        description: "สมาชิกเหล่านี้ไม่มีสิทธิ์เข้าถึงข้อมูลของคุณอีกต่อไป",
      },
      activity: {
        title: "กิจกรรมของทีมผู้ดูแล",
        emptyMessage: "ทีมผู้ดูแลของคุณยังไม่ได้เข้าถึงพื้นที่ทำงานของคุณ",
      },
      manageRequests: {
        title: "จัดการคำขอสิทธิ์การเข้าถึง",
        description:
          "สมาชิกทีมผู้ดูแลสามารถขอสิทธิ์ระดับจัดการได้จากพื้นที่ทำงานทีมผู้ดูแล อนุมัติหรือปฏิเสธคำขอด้านล่าง",
        caregiverNameFallback: "สมาชิกทีมผู้ดูแล",
        emailPending: "รอระบุอีเมล",
        pendingReview: "รอการตรวจสอบ",
        requestedTemplate: "ขอเมื่อ {time}",
        actions: {
          grant: "ให้สิทธิ์จัดการ",
          deny: "ปฏิเสธคำขอ",
        },
      },
      card: {
        access: {
          canEditTitle: "สิทธิ์แก้ไขข้อมูล",
          canEditDescription: "สมาชิกคนนี้สามารถเพิ่มหรือแก้ไขข้อมูลของคุณได้",
          viewOnlyTitle: "ดูได้อย่างเดียว",
          viewOnlyDescription: "สมาชิกคนนี้ดูข้อมูลได้ แต่ไม่สามารถแก้ไขได้",
          editToggleLabel: "สิทธิ์ในการแก้ไข",
          editToggleAriaEnable: "เปิดสิทธิ์แก้ไขสำหรับ {name}",
          editToggleAriaDisable: "ปิดสิทธิ์แก้ไขสำหรับ {name}",
        },
        meta: {
          invited: "เชิญเมื่อ {time}",
          accepted: "ยอมรับเมื่อ {time}",
          revoked: "ยกเลิกการเข้าถึงเมื่อ {time}",
        },
        invitationExpiry: {
          expiredTemplate: "คำเชิญหมดอายุ {time}",
          expiresTemplate: "คำเชิญจะหมดอายุ {time}",
        },
        actions: {
          resendInvitation: "ส่งคำเชิญอีกครั้ง",
          cancelInvitation: "ยกเลิกคำเชิญ",
        },
        dialogs: {
          cancelInvitation: {
            title: "ยกเลิกคำเชิญ?",
            descriptionTemplate:
              "คุณแน่ใจหรือไม่ว่าต้องการยกเลิกคำเชิญสำหรับ {name}? พวกเขาจะไม่สามารถยอมรับคำเชิญนี้ได้อีกต่อไป",
            cancel: "เก็บคำเชิญไว้",
            confirm: "ใช่, ยกเลิกคำเชิญ",
          },
          revokeAccess: {
            title: "เพิกถอนการเข้าถึง?",
            descriptionTemplate:
              "คุณแน่ใจหรือไม่ว่าต้องการเพิกถอนการเข้าถึงสำหรับ {name}? พวกเขาจะสูญเสียการเข้าถึงข้อมูลสุขภาพของคุณทันที",
            cancel: "คงสิทธิ์การเข้าถึงไว้",
            confirm: "ใช่, เพิกถอนการเข้าถึง",
          },
        },
        permissionsSheet: {
          title: "สิทธิ์",
          viewDetailsAria: "ดูรายละเอียดสิทธิ์",
          descriptionTemplate: "ระดับการเข้าถึง: {level}",
          whatTheyCanDo: "สิ่งที่สามารถทำได้",
          levels: {
            manage: "จัดการ",
            view: "ดูอย่างเดียว",
          },
          items: {
            viewDocuments: {
              label: "ดูเอกสาร",
              description: "สามารถดูเอกสารที่อัปโหลดได้",
            },
            uploadDocuments: {
              label: "อัปโหลดเอกสาร",
              description: "สามารถอัปโหลดเอกสารใหม่ได้",
            },
            readMessages: {
              label: "อ่านข้อความ",
              description: "สามารถดูเธรดข้อความได้",
            },
            sendMessages: {
              label: "ส่งข้อความ",
              description: "สามารถส่งข้อความถึงคุณและทีมของคุณได้",
            },
            viewTasks: {
              label: "ดูงาน",
              description: "สามารถดูรายการสิ่งที่ต้องทำและงานของคุณได้",
            },
            manageTasks: {
              label: "จัดการงาน",
              description: "สามารถสร้าง แก้ไข และทำงานให้เสร็จได้",
            },
          },
        },
        revokeButton: "ยกเลิกการเข้าถึง",
        sendingInvitation: "กำลังส่งคำเชิญ…",
        pending: "รอดำเนินการ",
        status: {
          pending: "รอดำเนินการ",
          accepted: "ยอมรับแล้ว",
          revoked: "ถูกยกเลิก",
        },
      },
      toasts: {
        inviteSent: "ส่งคำเชิญเรียบร้อยแล้ว",
        accessRevoked: "ยกเลิกการเข้าถึงแล้ว",
        permissionsUpdated: "อัปเดตสิทธิ์ของทีมผู้ดูแลแล้ว",
      },
    },
    patients: {
      breadcrumb: "ผู้ป่วยของฉัน",
      pageTitle: "ผู้ป่วยของฉัน",
      pageDescriptionTemplate:
        "{name} คุณมีสิทธิ์เข้าถึงข้อมูลสุขภาพของผู้ป่วยที่เชิญคุณอย่างปลอดภัย สามารถดูประวัติสุขภาพและสื่อสารผ่านระบบข้อความที่ปลอดภัยได้",
      empty: {
        title: "ยังไม่มีรายชื่อผู้ป่วย",
        description: "รอให้ผู้ป่วยเชิญคุณเข้าร่วมทีมผู้ดูแล เมื่อคุณยอมรับแล้ว รายชื่อจะปรากฏที่นี่",
      },
      active: {
        title: "ผู้ป่วยที่กำลังดูแล ({count})",
        description: "คุณมีสิทธิ์เข้าถึงข้อมูลสุขภาพและส่งข้อความถึงผู้ป่วยเหล่านี้ได้",
      },
      pending: {
        title: "คำเชิญที่รอการตอบรับ ({count})",
        description: "ผู้ป่วยเหล่านี้เชิญคุณแล้ว แต่คุณยังไม่ได้ยอมรับ",
      },
      card: {
        relationshipPrefix: "ความสัมพันธ์: {relationship}",
        status: {
          pending: "รอดำเนินการ",
          accepted: "ยอมรับแล้ว",
          revoked: "ถูกยกเลิก",
        },
        meta: {
          invited: "เชิญเมื่อ {time}",
          accepted: "ยอมรับเมื่อ {time}",
        },
        actions: {
          message: "ส่งข้อความ",
          acceptInvitation: "ยอมรับคำเชิญ",
          viewWorkspace: "ดูพื้นที่ทำงาน",
        },
        pending: "รอดำเนินการ",
      },
      toasts: {
        invitationAccepted: "รับคำเชิญแล้ว",
      },
    },
    timeline: {
      breadcrumb: "ไทม์ไลน์",
      pageTitle: "ไทม์ไลน์สุขภาพของคุณ",
      pageDescription:
        "เอกสารทุกฉบับที่ประมวลผลแล้วจะถูกสร้างเป็นเหตุการณ์สำคัญพร้อมวันที่ให้อัตโนมัติ คุณสามารถกรอง ส่งออก หรือเพิ่มเหตุการณ์เองได้เมื่อต้องการบันทึกรายละเอียดเพิ่มเติม",
      dateRange: {
        all: "ทั้งหมด",
        last3m: "3 เดือนล่าสุด",
        last6m: "6 เดือนล่าสุด",
        last1y: "1 ปีล่าสุด",
      },
      dateAgo: {
        today: "วันนี้",
        daysAgoTemplate: "{count} วันก่อน",
      },
      moreEventsTemplate: "อีก +{count} เหตุการณ์",
      eventTypes: {
        milestone: "เหตุการณ์สำคัญ",
        document: "เอกสาร",
        biomarker: "ตัวชี้วัด",
        appointment: "นัดหมาย",
        treatment: "การรักษา",
        alert: "การแจ้งเตือน",
        medication: "ยา",
        diagnosis: "การวินิจฉัย",
        test: "การตรวจ",
        scan: "ผลสแกน",
        consultation: "การปรึกษา",
        surgery: "การผ่าตัด",
      },
      status: {
        completed: "เสร็จสิ้น",
        pending: "รอดำเนินการ",
        cancelled: "ยกเลิก",
        upcoming: "เร็ว ๆ นี้",
      },
      severity: {
        low: "ต่ำ",
        medium: "ปานกลาง",
        high: "สูง",
      },
      filters: {
        label: "กรองเหตุการณ์ในไทม์ไลน์",
        placeholder: "กรองตามประเภทเหตุการณ์",
        allEvents: "เหตุการณ์ทั้งหมด",
      },
      views: {
        enhanced: "มุมมองแบบละเอียด",
        classic: "มุมมองแบบดั้งเดิม",
      },
      showingCount: "กำลังแสดง {filtered} จากทั้งหมด {total} เหตุการณ์",
      actions: {
        print: "พิมพ์ไทม์ไลน์",
        exportCsv: "ส่งออกเป็น CSV",
      },
      dateUnknown: "ไม่ทราบวันที่",
      uploadedDateDetailTemplate: "อัปโหลด {date}",
      empty:
        "ไม่พบเหตุการณ์ที่ตรงกับตัวกรองนี้ Polaris จะเพิ่มเหตุการณ์ใหม่ให้อัตโนมัติเมื่อมีเอกสารเข้าสู่ระบบ",
      group: {
        unscheduled: "ยังไม่ได้นัดหมาย",
      },
      event: {
        sourceLinked: "ที่มา: เอกสารแนบ",
      },
      csv: {
        headers: {
          date: "วันที่",
          type: "ประเภท",
          title: "ชื่อเหตุการณ์",
          description: "รายละเอียด",
          documentId: "รหัสเอกสาร",
          status: "สถานะ",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "การปรึกษาเบื้องต้น",
          description: "การพบกันครั้งแรกเพื่อพูดคุยเรื่องอาการและประวัติทางการแพทย์",
        },
        bloodWorkResults: {
          title: "ผลตรวจเลือด",
          description: "ตรวจความสมบูรณ์ของเม็ดเลือดและแผงเมตาบอลิซึมเรียบร้อย",
        },
        mriScan: {
          title: "การตรวจ MRI",
          description: "ทำ MRI เพื่อประเมินความเสียหายของข้อ",
        },
        treatmentPlanStarted: {
          title: "เริ่มแผนการรักษา",
          description: "เริ่มกายภาพบำบัดและแผนการใช้ยา",
        },
        progressReview: {
          title: "ทบทวนความคืบหน้า",
          description: "ตรวจติดตามรายเดือนเพื่อประเมินความคืบหน้าการรักษา",
        },
        biomarkerUpdate: {
          title: "อัปเดตไบโอมาร์กเกอร์",
          description: "ตัวบ่งชี้การอักเสบมีแนวโน้มดีขึ้น",
        },
        medicalDocumentUpload: {
          title: "อัปโหลดเอกสารทางการแพทย์",
          description: "อัปโหลดรายงานการส่งต่อจากผู้เชี่ยวชาญแล้ว",
        },
        medicationInteractionAlert: {
          title: "แจ้งเตือน: ปฏิกิริยาระหว่างยา",
          description: "ตรวจพบปฏิกิริยาที่อาจเกิดขึ้นระหว่างยาที่ใช้อยู่",
        },
        followUpAppointment: {
          title: "นัดติดตามผล",
          description: "ทบทวนรายไตรมาสกับแพทย์เวชปฏิบัติทั่วไป",
        },
        newPrescription: {
          title: "ใบสั่งยาใหม่",
          description: "อัปเดตใบสั่งยา",
        },
      },
      mobileSummary: {
        text: "ไทม์ไลน์สุขภาพที่จัดระเบียบแล้ว สร้างจากเวชระเบียนของคุณโดยอัตโนมัติ",
        nextStep: "ดูกิจกรรมล่าสุด",
      },
    },
    selfReports: {
      breadcrumb: "บันทึกอาการ",
      pageTitle: "บันทึกอาการประจำวัน",
      pageDescription: "อาการในแต่ละวัน การอัปเดตความเป็นอยู่ และบันทึกส่วนตัวของคุณ",
      assistantSummary: {
        empty:
          "ยังไม่มีบันทึกตนเอง เพิ่มบันทึกสั้น ๆ เพื่อให้ผู้ช่วยช่วยสรุปแนวโน้มสำหรับทีมดูแลของคุณได้",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " เกี่ยวกับ {symptom}",
        dateLabelTemplate: " บันทึกเมื่อ {date}",
        summaryOneTemplate:
          "ล่าสุด {category}{severityLabel}{symptomLabel}{dateLabel} มีบันทึกรวมทั้งหมด 1 รายการ",
        summaryManyTemplate:
          "ล่าสุด {category}{severityLabel}{symptomLabel}{dateLabel} มีบันทึกรวมทั้งหมด {count} รายการ",
      },
      filter: {
        label: "กรองบันทึก",
        placeholder: "กรองตามหมวดหมู่",
        all: "ทุกหมวดหมู่",
      },
      empty:
        "ยังไม่มีบันทึกสำหรับตัวกรองนี้ ลองเพิ่มบันทึกใหม่เพื่อให้ผู้ช่วยติดตามอาการของคุณได้อย่างต่อเนื่อง",
      list: {
        symptom: "อาการ: {value}",
        severity: "ความรุนแรง: {value}",
      },
      dialog: {
        trigger: "เพิ่มบันทึก",
        title: "เพิ่มบันทึกอาการ",
        description:
          "บันทึกการเปลี่ยนแปลงสั้น ๆ เพื่อให้ทีมดูแลและผู้ช่วย AI เห็นแนวโน้มสุขภาพของคุณระหว่างการนัดหมาย",
        form: {
          categoryLabel: "หมวดหมู่",
          categoryPlaceholder: "เช่น อาการ, อารมณ์",
          categorySuggestionsLabel: "หมวดหมู่แนะนำ",
          categorySuggestions: {
            symptom: "อาการ",
            mood: "อารมณ์",
            medication: "ยา",
            treatment: "การรักษา",
            sleep: "การนอนหลับ",
            energy: "พลังงาน",
          },
          recordedLabel: "บันทึกเมื่อ",
          symptomLabel: "อาการ (ระบุหรือไม่ก็ได้)",
          symptomPlaceholder: "มีอะไรเปลี่ยนแปลงบ้าง?",
          severityLabel: "ความรุนแรง",
          severityPlaceholder: "เลือกระดับความรุนแรง",
          severityOptions: {
            none: "ไม่มี",
            mild: "น้อย",
            moderate: "ปานกลาง",
            severe: "มาก",
            critical: "วิกฤต",
          },
          notesLabel: "บันทึกเพิ่มเติม",
          notesPlaceholder:
            "เล่าให้ฟังว่าคุณสังเกตเห็นอะไร รู้สึกอย่างไร หรือมีอะไรที่อยากให้ทีมดูแลทราบ",
          saveButton: "บันทึก",
          saving: "กำลังบันทึก…",
          cancel: "ยกเลิก",
        },
        dictation: {
          start: "ใช้ไมโครโฟน",
          startAria: "ใช้ไมโครโฟนเพื่อบันทึกรายงานตนเองด้วยเสียง",
          disclosureTitle: "ก่อนอนุญาตให้ใช้ไมโครโฟน",
          disclosureDescription:
            "หากดำเนินการต่อ เสียงจากไมโครโฟนจะถูกสตรีมไปยัง Google เพื่อถอดเสียงแบบสดจนกว่าคุณจะหยุดหรือออกจากหน้านี้ Polaris จะไม่จัดเก็บเสียงที่บันทึกไว้ และจะไม่มีการเพิ่มข้อมูลลงในเวชระเบียนของคุณจนกว่าคุณจะตรวจทานและบันทึกรายงานตนเอง",
          disclosureContinue: "ดำเนินการต่อด้วยไมโครโฟน",
          disclosureCancel: "ยังไม่ใช่ตอนนี้",
          stop: "หยุด",
          cancel: "ยกเลิกการบันทึกเสียง",
          listening: "กำลังฟัง... พูดตามธรรมชาติ แล้วหยุดเพื่อตรวจทาน",
          useTranscript: "ใช้ข้อความถอดเสียง",
          drafting: "กำลังสร้างฉบับร่าง...",
          generated: "สร้างจากเสียงแล้ว โปรดตรวจทานก่อนบันทึก",
          safetyReminder:
            "บันทึกนี้กล่าวถึงอาการเร่งด่วน หากอาจเป็นเหตุฉุกเฉิน โปรดติดต่อบริการฉุกเฉินหรือทีมดูแลของคุณ",
          draftError:
            "เราไม่สามารถจัดรูปแบบเสียงโดยอัตโนมัติได้ ข้อความถอดเสียงถูกใส่ไว้ในช่องหมายเหตุเพื่อให้ตรวจทาน",
          errors: {
            "microphone-unavailable":
              "การเข้าถึงไมโครโฟนถูกบล็อกหรือไม่พร้อมใช้งาน คุณยังสามารถพิมพ์บันทึกได้",
            "token-unavailable":
              "ขณะนี้ไม่สามารถใช้การบันทึกเสียงได้ คุณยังสามารถพิมพ์บันทึกได้",
            "connection-failed":
              "การบันทึกเสียงถูกตัดการเชื่อมต่อ คุณสามารถลองอีกครั้งหรือพิมพ์บันทึกได้",
            "not-supported":
              "เบราว์เซอร์นี้ไม่รองรับการบันทึกเสียงด้วยไมโครโฟน คุณยังสามารถพิมพ์บันทึกได้",
          },
        },
      },
      toasts: {
        saved: "บันทึกข้อมูลเรียบร้อยแล้ว",
        saveError: "ไม่สามารถบันทึกได้ โปรดลองใหม่อีกครั้ง",
        invalid: "กรุณาตรวจสอบช่องที่ระบุ แล้วลองใหม่อีกครั้ง",
      },
      page: {
        cardTitle: "รายงานด้วยตนเองของผู้ป่วย",
        cardDescription: "ดูอาการ อารมณ์ และประสบการณ์ที่ผู้ป่วยรายงาน",
        viewOnlyTitle: "สิทธิ์ดูอย่างเดียว",
        viewOnlyDescription:
          "คุณมีสิทธิ์อ่านอย่างเดียวสำหรับรายงานด้วยตนเองของผู้ป่วยรายนี้ ไม่สามารถเพิ่มรายการใหม่ได้",
        filterLabel: "หมวดหมู่:",
        filterPlaceholder: "กรองตามหมวดหมู่",
        filterAll: "ทุกหมวดหมู่",
        countTemplate: "พบ {count} รายงาน",
        fallbackTitle: "รายงานด้วยตนเอง",
        severityLabel: "ความรุนแรง {value}",
      },
    },
    trials: {
      resultsExperience: clinicalTrialResultsExperienceFallback,
      breadcrumb: "การทดลองทางคลินิก",
      pageTitle: "ค้นหาการทดลองทางคลินิก",
      pageDescriptionTemplate:
        "ผลลัพธ์เหล่านี้รวมคำแนะนำจาก Polaris และการค้นคว้าเชิงลึก ช่วยให้คุณตรวจสอบคุณสมบัติ คัดกรอง และสร้างสรุปเพื่อแชร์กับทีมดูแลได้อย่างมั่นใจ",
      matching: {
        title: "ระบบจับคู่การทดลองทางคลินิก",
        statusLabels: {
          pending: "กำลังเตรียมการ",
          queued: "รอคิวประมวลผล",
          processing: "กำลังประมวลผล",
          completed: "เสร็จสิ้น",
          failed: "ล้มเหลว",
          idle: "ยังไม่ได้เริ่มการจับคู่",
        },
        descriptions: {
          recently: "เมื่อสักครู่",
          completed: "ประมวลผลเสร็จสิ้นเมื่อ {time}",
          failed: "พยายามล่าสุด ({time}) ล้มเหลว",
          failedWithError: "พยายามล่าสุด ({time}) ล้มเหลว: {error}",
          processing: "กำลังจับคู่ข้อมูล อาจใช้เวลา 2-3 นาที",
          queued: "กำลังรอคิวเพื่อเริ่มกระบวนการจับคู่",
          idle: "กดเริ่มเพื่อค้นหาการทดลองที่เหมาะสม",
        },
        matches: {
          singular: "พบ {count} การทดลองจากการค้นหาล่าสุด",
          plural: "พบ {count} การทดลองจากการค้นหาล่าสุด",
          none: "ยังไม่พบการทดลองที่เหมาะสม",
        },
        updatedLabel: "อัปเดตเมื่อ {time}",
        assessment: {
          label: "ระดับความละเอียดในการประเมิน",
          descriptionTemplate:
            "ระบบจะประเมินรายละเอียดการทดลอง {limit} รายการแรก (สูงสุด {max}) {hint}",
          selectAria: "เลือกระดับความละเอียด",
          placeholder: "เลือกระดับความละเอียด",
          optionTemplate: "การทดลองอันดับที่ {count}",
          hints: {
            fastest: "เร็วที่สุด (~15 วินาที)",
            balanced: "สมดุล (~30-45 วินาที)",
            deeper: "ละเอียดขึ้น (~1 นาที)",
            thorough: "ละเอียดที่สุด (~2+ นาที)",
          },
        },
        buttons: {
          running: "กำลังค้นหา…",
          rerun: "ค้นหาใหม่อีกครั้ง",
          start: "ค้นหาการทดลอง",
        },
        advancedSearch: {
          toggleSimple: "แบบง่าย",
          toggleAdvanced: "ขั้นสูง",
          title: "ค้นหาขั้นสูง",
          fields: {
            conditionLabel: "โรค",
            conditionPlaceholder: "เช่น เมลาโนมาแพร่กระจาย",
            locationLabel: "สถานที่",
            locationPlaceholder: "เมือง/รัฐ/ประเทศ",
            biomarkersLabel: "ไบโอมาร์คเกอร์",
            biomarkersPlaceholder: "เช่น PD-L1 เป็นบวก, TMB สูง, MSI-H",
            mutationsLabel: "การกลายพันธุ์",
            mutationsPlaceholder: "เช่น KRAS G12C, BRAF V600E",
            keywordsLabel: "คีย์เวิร์ด",
            keywordsPlaceholder: "คำเพิ่มเติม, คำพ้อง, ข้อมูลระยะโรค…",
            commaSeparatedHint: "คั่นด้วยเครื่องหมายจุลภาค",
          },
          therapyFocus: {
            label: "แนวทางการรักษา",
            placeholder: "อัตโนมัติ",
            autoRecommended: "อัตโนมัติ (แนะนำ)",
            targeted: "การรักษาแบบมุ่งเป้า",
            immunotherapy: "ภูมิคุ้มกันบำบัด",
            cell: "เซลล์บำบัด",
          },
          strictLocation: {
            ariaLabel: "สถานที่แบบเข้มงวด",
            label: "จับคู่สถานที่แบบเข้มงวด",
          },
        },
        paymentRequiredToast: "กรุณาเติมเครดิตเพื่อเริ่มการจับคู่หรือประเมินผล",
        progressLabel: "ความคืบหน้าการจับคู่",
      },
      empty: {
        title: "กำลังค้นหาการทดลองที่เหมาะกับคุณ",
        description:
          "หลังจาก Polaris วิเคราะห์เวชระเบียนของคุณแล้ว การทดลองทางคลินิกที่อาจเหมาะสมกับคุณจะแสดงที่นี่",
        ctaLabel: "กลับไปที่เอกสาร",
      },
      wizard: {
        eligibility: {
          title: "ประเมินคุณสมบัติ",
          description:
            "ตรวจสอบการทดลองที่เหมาะสมที่สุด พร้อมเช็คว่าข้อมูลของคุณตรงตามเกณฑ์รับสมัครหรือไม่",
        },
        filters: {
          title: "กรองและคัดเลือก",
          description:
            "ใช้ตัวกรอง เช่น สถานที่และระยะการทดลอง เพื่อคัดเลือกตัวเลือกที่ใช่สำหรับคุณ",
        },
        share: {
          title: "แชร์สรุปข้อมูล",
          description: "สร้างสรุปที่เข้าใจง่ายเพื่อส่งต่อให้แพทย์หรือทีมผู้ดูแลของคุณ",
        },
      },
      hero: {
        title: "ผู้ช่วยค้นหาการทดลองทางคลินิก",
        descriptionTemplate:
          "{name} ผลลัพธ์เหล่านี้เรียงการทดลองตามความเกี่ยวข้องโดยประมาณ โปรดตรวจสอบเหตุผลและเกณฑ์ที่ยังไม่ทราบร่วมกับทีมดูแลของคุณ",
      },
      eligibility: {
        headerTitle: "การทดลองที่เรียงตามความเกี่ยวข้อง",
        headerDescriptionTemplate:
          "Polaris วิเคราะห์การทดลอง {total} รายการและเรียงลำดับโดยใช้ข้อมูลสุขภาพที่มีอยู่",
        continueToFilters: "ไปยังตัวกรอง",
        labels: {
          location: "สถานที่",
          score: "คะแนนความเกี่ยวข้องแบบประมาณการ",
          matchedCriteria: "ข้อมูลโปรไฟล์ที่นำมาพิจารณา",
          noCriteria: "ยังไม่ระบุเกณฑ์",
          nextSteps: "เกณฑ์ที่ไม่ทราบหรือข้อมูลที่ขาด",
          nothingOutstanding: "ไม่มีการบันทึกเกณฑ์ที่ไม่ทราบ แต่ยังไม่ได้ยืนยันคุณสมบัติ",
          matchedOn: "จับคู่เมื่อ {time}",
        },
        infoTitle: "Polaris ไม่ได้ตัดสินคุณสมบัติในการเข้าร่วม",
        infoDescription:
          "คะแนนความเกี่ยวข้องเป็นการประมาณเพื่อจัดลำดับการทดลองจากข้อมูลที่มีอยู่ ไม่ใช่ความน่าจะเป็นของคุณสมบัติ มีเพียงสถานที่ทดลองร่วมกับแพทย์ของคุณเท่านั้นที่ยืนยันคุณสมบัติได้หลังตรวจสอบเกณฑ์การรับเข้าและคัดออกทั้งหมด",
        badge: {
          recommendation: "แนะนำโดย Polaris",
          research: "จากการค้นคว้าเชิงลึก",
        },
        statusUnknown: "ไม่ระบุสถานะ",
      },
      csvHeaders: {
        nctId: "NCT ID",
        title: "ชื่อหัวข้อ",
        phase: "ระยะ",
        location: "สถานที่",
        decision: "การตัดสินใจ",
        rationale: "เหตุผล",
        score: "คะแนน",
      },
      filterBar: {
        country: "ประเทศ",
        decision: "การตัดสินใจ",
        phase: "ระยะ",
        exportSelected: "ส่งออก ({count})",
        exportCsv: "ส่งออก CSV",
        exportPdf: "ส่งออก PDF",
        copySelected: "คัดลอกรายการที่เลือก ({count})",
        showingTemplate: "{count} การทดลอง",
        all: "ทั้งหมด",
        preparing: "กำลังเตรียม…",
      },
      grouping: {
        targeted: "การรักษาแบบมุ่งเป้า",
        immunotherapy: "ภูมิคุ้มกันบำบัด",
        cell: "เซลล์บำบัด",
        other: "การทดลองอื่น ๆ",
        trialCount: "{count} การทดลอง",
      },
      card: {
        selectAria: "เลือก {title}",
        score: "คะแนน {score}",
        recruiting: "กำลังรับสมัคร",
        analysis: "การวิเคราะห์",
        nctPrefix: "NCT",
        assessNow: "ประเมินทันที",
        assessing: "กำลังประเมิน…",
        matchedCriteria: "เกณฑ์ที่ตรงกัน",
        missingInfo: "ข้อมูลที่ขาดหาย",
        moreTemplate: "อีก +{count} รายการ",
      },
      actions: {
        shareSummaryError: "กรุณาเลือกการทดลองอย่างน้อยหนึ่งรายการเพื่อสร้างสรุป",
        shareSummaryMismatch:
          "การทดลองที่เลือกไม่สามารถใช้งานได้แล้ว กรุณารีเฟรชและลองใหม่",
        shareSummaryBuildError: "ไม่สามารถสร้างสรุปของคุณได้ กรุณาลองใหม่อีกครั้ง",
        insufficientData:
          "จำเป็นต้องมีเอกสารหรือรายงานด้วยตนเองอย่างน้อยหนึ่งรายการเพื่อเริ่มการจับคู่การทดลองทางคลินิก",
        cloudflareError: "สภาพแวดล้อม Cloudflare ไม่พร้อมใช้งาน",
        startMatchingError: "ไม่สามารถเริ่มการจับคู่การทดลองได้ กรุณาลองใหม่",
        trialIdRequired: "ต้องระบุ ID การทดลอง",
        nctIdRequired: "ต้องระบุ NCT ID",
        trialNotFound: "ไม่พบการทดลอง",
        assessError: "ไม่สามารถประเมินการทดลองได้ กรุณาลองใหม่",
        unsupportedAction: "การกระทำที่ไม่รองรับ",
      },
      shareSummary: {
        titleTemplate: "รายการคัดเลือกการทดลองทางคลินิกสำหรับ {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "คะแนนความเกี่ยวข้องแบบประมาณการ {score}/100",
        statusTemplate: "สถานะ: {status}.",
        locationTemplate: "สถานที่: {location}.",
        sponsorTemplate: "ผู้สนับสนุน: {sponsor}.",
        matchedTemplate: "ข้อมูลโปรไฟล์ที่นำมาพิจารณา: {criteria}.",
        missingTemplate: "เกณฑ์ที่ไม่ทราบหรือข้อมูลที่ขาด: {items}.",
        footer:
          "Polaris จัดลำดับด้วยการประมาณ คะแนนไม่ใช่ความน่าจะเป็นของคุณสมบัติ สถานที่ทดลองและแพทย์ของคุณต้องตรวจสอบเกณฑ์ทั้งหมดเพื่อยืนยันคุณสมบัติ",
      },
      toasts: {
        assessmentStarted: "เริ่มการประเมินแล้ว ผลลัพธ์จะปรากฏในไม่ช้า",
        matchingStarted: "เริ่มการจับคู่การทดลองแล้ว เราจะรีเฟรชผลลัพธ์ทันทีที่พร้อม",
      },
      payment: {
        creditsRequiredTitle: "ต้องใช้เครดิต",
        creditsRequiredDesc:
          "คุณมีเครดิตไม่เพียงพอสำหรับการจับคู่การทดลอง แต่ละการวิเคราะห์มีค่าใช้จ่าย {credits} เครดิต",
        availableCredits: "มี {count} เครดิต",
        freeRunsLeft: "เหลือใช้งานฟรี {runs} ครั้ง ({credits} เครดิตทดลอง)",
        purchaseButton: "ซื้อเครดิต",
      },
      filters: {
        headerTitle: "กรองและคัดเลือก",
        subtextTemplate:
          "แสดง {shown} จาก {total} การทดลองที่พบ เลือกการทดลองที่คุณสนใจเพื่อนำไปสร้างสรุปสำหรับแชร์",
        recruitingFocus: "แสดงเฉพาะ {count} การทดลองที่กำลังเปิดรับผู้เข้าร่วม",
        recruitingDisabled: "แสดงทุกสถานะรวมถึงการทดลองที่ปิดรับแล้ว",
        actions: {
          selectAllFiltered: "เลือกทั้งหมดที่ผ่านตัวกรอง",
          clearSelection: "ล้างการเลือก",
          continueToShare: "ดำเนินการสร้างสรุป",
        },
        groups: {
          location: "สถานที่",
          decision: "ป้ายกำกับที่โมเดลสร้าง",
          status: "สถานะ",
          all: "ทั้งหมด",
          recruiting: "กำลังเปิดรับสมัคร",
          statusHint:
            "ตัวกรอง 'กำลังเปิดรับสมัคร' จะแสดงการทดลองที่ยังรับผู้เข้าร่วมก่อนเป็นอันดับแรก",
        },
        card: {
          sourceRecommendation: "แนะนำ",
          sourceResearch: "จากการค้นคว้า",
          statusUnknown: "ไม่ระบุสถานะ",
          phasePrefix: "ระยะ {phase}",
          remote: "ทางไกล",
          scoreLabel: "คะแนน {score}",
          lastAssessed: "ประเมินล่าสุด {time}",
          origin: "ที่มา: {origin}",
          includeInSummary: "เพิ่มในสรุป",
          selected: "เลือกแล้ว",
          addToSummary: "เพิ่มในสรุป",
        },
        empty: "ไม่พบการทดลองที่ตรงกับตัวกรอง ลองปรับเปลี่ยนเกณฑ์ให้กว้างขึ้นอีกนิดนะครับ/คะ",
      },
      share: {
        headerTitle: "สรุปพร้อมแชร์",
        headerDescription:
          "เลือกการทดลองที่คุณต้องการเน้น และสร้างสรุปที่พร้อมคัดลอกไปวางเพื่อส่งต่อให้ทีมผู้ดูแลหรือแพทย์ได้ทันที",
        actions: {
          back: "ย้อนกลับ",
          preparing: "กำลังเตรียม…",
          copySummary: "คัดลอกสรุป ({count})",
        },
        info: {
          title: "ทำไมถึงควรแชร์สรุปนี้?",
          description:
            "สรุปนี้รวบรวมข้อมูลสำคัญ คะแนนความเหมาะสม และรายละเอียดหลัก ๆ เพื่อช่วยให้ทีมดูแลของคุณตัดสินใจได้รวดเร็วขึ้น นอกจากนี้คุณยังสามารถใช้สรุปนี้กับผู้ช่วย Polaris เพื่อวางแผนขั้นตอนถัดไปได้อีกด้วย",
          openAssistant: "เปิดพื้นที่ผู้ช่วย",
        },
        selectedTrials: "การทดลองที่เลือก",
        adjustFilters: "ปรับตัวกรองเพื่อเลือกการทดลองเพิ่ม",
        summaryPreview: "ตัวอย่างสรุป",
        readyBadge: "พร้อมแชร์",
        placeholder: "เลือกการทดลองที่ต้องการ แล้วกด 'คัดลอกสรุป' เพื่อนำข้อมูลไปใช้งานต่อ",
        toasts: {
          copied: "คัดลอกสรุปเรียบร้อยแล้ว",
          readyTitle: "เตรียมสรุปเรียบร้อย",
          readyDescription: "คุณสามารถคัดลอกข้อความจากตัวอย่างด้านล่างได้เลย",
          selectAtLeastOne: "กรุณาเลือกการทดลองอย่างน้อยหนึ่งรายการ",
        },
      },
      detailModal: {
        title: "รายละเอียดการทดลอง",
        viewOnCtGov: "ดูใน ClinicalTrials.gov",
        close: "ปิด",
        sections: {
          overview: "ภาพรวม",
          eligibility: "คุณสมบัติ",
          criteria: "เกณฑ์ที่ตรงกัน",
          missingInfo: "ข้อมูลที่ยังขาด",
          whyFit: "ทำไมอาจเหมาะกับคุณ",
          doubleCheck: "สิ่งที่ควรตรวจสอบซ้ำ",
          participation: "ข้อมูลพื้นฐานการเข้าร่วม",
          nextSteps: "ขั้นตอนถัดไป",
        },
        labels: {
          nctId: "รหัส NCT",
          title: "ชื่อการทดลอง",
          status: "สถานะ",
          phase: "ระยะการทดลอง",
          location: "สถานที่",
          sponsor: "ผู้สนับสนุน",
          decision: "ป้ายกำกับที่โมเดลสร้าง",
          rationale: "เหตุผลประกอบ",
          matchLevel: "ระดับความเหมาะสม",
          score: "คะแนน",
          scoreValueTemplate: "{score}/100",
          matchedOn: "จับคู่เมื่อ",
          source: "แหล่งที่มา",
          origin: "จับคู่ผ่าน",
          none: "ไม่มี",
          notSpecified: "ไม่ระบุ",
          matchedCriteria: "เกณฑ์ที่ตรงกัน",
          therapyFocus: "จุดเน้นการรักษา",
          therapyFocusUnknown: "ไม่สามารถระบุจุดเน้นการรักษาได้",
          needsClarification: "ต้องการคำชี้แจงเพิ่มเติม",
          matchStrength: "ระดับความตรงกัน",
          matchedUnknown: "ไม่มีข้อมูลเวลาการจับคู่",
          criteriaMet: "ตรงตาม",
          criteriaNotMet: "ไม่ตรงตาม",
          criteriaUnclear: "ไม่ชัดเจน",
          registryUpdated: "อัปเดตทะเบียน {date}",
          scoreBreakdown: "รายละเอียดคะแนน",
        },
        summary: {
          title: "สรุป",
          description: "ข้อมูลสำคัญที่ควรแจ้งผู้ดูแลหรือแพทย์ของคุณ",
        },
        buttons: {
          rerun: "ประเมินใหม่",
          assessing: "กำลังประเมิน…",
        },
        notes: {
          safety:
            "ข้อมูลเหล่านี้เป็นเพียงข้อมูลประกอบ กรุณายืนยันคุณสมบัติและรายละเอียดกับทีมแพทย์และผู้ประสานงานการทดลองทางคลินิก",
          focus:
            "เราเน้นการทดลองทางคลินิกด้านการรักษาแบบมุ่งเป้า ภูมิคุ้มกันบำบัด และเซลล์บำบัดเป็นอันดับแรก ทำการจับคู่ใหม่หากมีเวชระเบียนหรือตัวบ่งชี้ทางชีวภาพใหม่",
        },
        fallbacks: {
          rationale: "สรุปคุณสมบัติจะแสดงที่นี่เมื่อประเมินเสร็จสิ้น",
          noMissing: "ไม่พบข้อมูลที่ขาดหาย ทีมแพทย์ของคุณสามารถยืนยันคุณสมบัติขั้นสุดท้ายได้",
        },
        therapyFocus: {
          targeted: "เน้นการรักษาแบบมุ่งเป้า",
          immunotherapy: "เน้นภูมิคุ้มกันบำบัด",
          cell: "เน้นเซลล์บำบัด",
        },
      },
      mobileSummary: {
        text: "การจับคู่ขั้นสูงระหว่างการวินิจฉัยและประวัติของคุณกับการทดลองทางคลินิกที่กำลังรับสมัคร",
        nextStep: "เริ่มการจับคู่",
      },
      printHeader: {
        title: "รายงานการทดลองทางคลินิก Polaris",
        subtitle: "รายการทดลองทางคลินิกที่คัดเลือก",
      },
    },
    guidelines: {
      versionTemplate: "เวอร์ชัน {version}",
      versionWithDateTemplate: "เวอร์ชัน {version} ({date})",
      markdown: {
        executiveSummary: "บทสรุปผู้บริหาร",
        diagnosis: "การวินิจฉัย",
        oneLineSummary: "สรุปในบรรทัดเดียว",
        tnmStaging: "การจัดระยะ TNM",
        molecularProfile: "โปรไฟล์ระดับโมเลกุล",
        criticalDataGaps: "ช่องว่างข้อมูลที่สำคัญ",
        treatmentStrategy: "กลยุทธ์การรักษา",
        treatmentPaths: "แนวทางการรักษา",
        suggestedTimeline: "ตารางเวลาที่แนะนำ",
        clinicalTrialKeywords: "คำสำคัญสำหรับการทดลองทางคลินิก",
        toxicitySafety: "การจัดการความเป็นพิษและความปลอดภัย",
        sideEffectMatrix: "ตารางผลข้างเคียง",
        prehabilitationPlan: "แผนการเตรียมตัวก่อนการรักษา",
        holisticCare: "การดูแลแบบองค์รวม",
        nutritionStrategy: "กลยุทธ์ด้านโภชนาการ",
        supplementInteractions: "อันตรกิริยาของผลิตภัณฑ์เสริมอาหาร",
        psychosocial: "การสนับสนุนด้านจิตสังคม",
        labels: {
          tumor: "เนื้องอก",
          nodes: "ต่อมน้ำเหลือง",
          metastasis: "การแพร่กระจาย",
          clinicalStage: "ระยะทางคลินิก",
          stageExplanation: "คำอธิบายระยะของโรค",
          visualImplication: "ความหมายจากภาพถ่ายทางการแพทย์",
          prognosticImplication: "ความหมายเชิงพยากรณ์โรค",
          urgency: "ความเร่งด่วน",
          mechanism: "กลไก",
          protocol: "โปรโตคอล",
          contraindications: "คำเตือนข้อห้ามใช้",
          estimatedDuration: "ระยะเวลาโดยประมาณ",
          description: "คำอธิบาย",
          phase: "ระยะ",
          keywords: "คำสำคัญ",
          acute: "เฉียบพลัน",
          cumulative: "สะสม",
          longTerm: "ระยะยาว",
          timing: "ระยะเวลา",
          rationale: "เหตุผล",
          dietaryApproach: "แนวทางด้านอาหาร",
          recommendations: "คำแนะนำ",
          biomarker: "ไบโอมาร์กเกอร์",
          result: "ผลลัพธ์",
          type: "ประเภท",
          significance: "ความสำคัญ",
          interaction: "อันตรกิริยา",
          missingTest: "การตรวจที่ขาดหายไป",
          heritableRiskAnalysis: "การวิเคราะห์ความเสี่ยงทางพันธุกรรม",
          familialPattern: "รูปแบบทางครอบครัว",
          caregiverGuidance: "คำแนะนำสำหรับผู้ดูแล",
          context: "บริบท",
          doctorDiscussionGuide: "คู่มือการสนทนากับแพทย์",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "สรุปการวินิจฉัย",
          },
          tnm: {
            title: "เจาะลึกการจัดระยะ TNM",
            tumor: "T - เนื้องอก",
            visualImplication: "ความหมายเชิงภาพ:",
            nodes: "N - ต่อมน้ำเหลือง",
            prognosticImplication: "ความหมายเชิงพยากรณ์โรค:",
            metastasis: "M - การแพร่กระจาย",
            clinicalStage: "กลุ่มระยะทางคลินิก",
            notAvailable: "ไม่มีข้อมูลการจัดระยะ TNM",
            notAvailableDesc:
              "ไม่พบรายละเอียดการจัดระยะในเวชระเบียนของคุณ โปรดปรึกษาแพทย์มะเร็งเพื่อขอข้อมูลระยะที่ครบถ้วน",
          },
          molecular: {
            title: 'โปรไฟล์ระดับโมเลกุลและชีวภาพ ("ลายนิ้วมือ")',
            understanding: "ทำความเข้าใจไบโอมาร์กเกอร์:",
            prognosticLabel: "ตัวบ่งชี้เชิงพยากรณ์โรค:",
            prognosticDesc: "บ่งบอกว่าโรครุนแรงเพียงใด",
            predictiveLabel: "ตัวบ่งชี้เชิงทำนาย:",
            predictiveDesc: "บ่งบอกว่ายาชนิดใดได้ผลดีที่สุด",
            bothLabel: "ทั้งสอง:",
            bothDesc: "ตัวบ่งชี้ที่มีคุณค่าทั้งเชิงพยากรณ์และเชิงทำนาย",
          },
          gaps: {
            title: "ช่องว่างข้อมูลสำคัญ (ต้องดำเนินการ)",
            nextSteps: "ขั้นตอนถัดไป:",
            requestTests:
              "ขอให้แพทย์มะเร็งสั่งตรวจรายการนี้โดยเร็ว การตรวจเหล่านี้เป็นข้อกำหนดตามแนวทาง NCCN เพื่อการวางแผนการรักษาที่เหมาะสมที่สุด",
          },
        },
        doctorQuestions: {
          title: "คู่มือคุยกับแพทย์",
          howToUse: {
            title: "วิธีใช้คู่มือนี้:",
            description:
              "คำถามเหล่านี้ถูกปรับให้เข้ากับสถานการณ์ทางการแพทย์ของคุณ และออกแบบเพื่อช่วยให้คุณสนทนากับแพทย์มะเร็งได้อย่างมีประสิทธิภาพ คุณสามารถคัดลอกไปใส่โน้ตหรือพิมพ์หน้านี้เพื่อนำไปพบแพทย์ได้",
          },
          copyAll: "คัดลอกคำถามทั้งหมด",
          critical: {
            title: "คำถามเร่งด่วน",
            description:
              "คำถามเหล่านี้ครอบคลุมประเด็นเร่งด่วนหรือสำคัญมากของการดูแล ซึ่งควรหารือโดยเร็วที่สุด",
          },
          important: {
            title: "คำถามสำคัญ",
            description:
              "คำถามเหล่านี้จะช่วยให้ชัดเจนในการตัดสินใจรักษาที่สำคัญและช่วยปรับแผนการดูแลให้เหมาะสม",
          },
          helpful: {
            title: "คำถามเพิ่มเติม",
            description:
              "คำถามเหล่านี้ช่วยให้ได้มุมมองเพิ่มเติมและทำความเข้าใจภาวะโรคและการรักษาของคุณได้ดียิ่งขึ้น",
          },
          noQuestions:
            "ไม่พบคำถามเฉพาะเจาะจง โปรดหารือแผนการรักษาและข้อกังวลกับแพทย์มะเร็งของคุณ",
          whyMatters: "เหตุผลที่สำคัญ:",
          copied: "คัดลอกแล้ว!",
          copy: "คัดลอก",
          toasts: {
            questionCopied: "คัดลอกคำถามไปยังคลิปบอร์ดแล้ว",
            allCopied: "คัดลอกคำถามทั้งหมดไปยังคลิปบอร์ดแล้ว",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "สอดคล้อง",
            partiallyCompliant: "สอดคล้องบางส่วน",
            needsOptimization: "ต้องปรับให้เหมาะสม",
            criticalGaps: "ช่องว่างวิกฤต",
          },
          overallAssessment: {
            title: "การประเมินโดยรวม",
            statusLabel: "สถานะความสอดคล้องกับ NCCN:",
            scoreLabel: "คะแนนความสอดคล้อง:",
            scoreVisualization: "การแสดงผลคะแนน:",
          },
          summary: {
            title: "สรุปผู้บริหาร",
          },
          insights: {
            title: "รายงานนี้ประกอบด้วยอะไร",
            diagnosis: {
              title: "การวินิจฉัยแบบแม่นยำ",
              description: "การจัดระยะ TNM, โปรไฟล์ระดับโมเลกุล และช่องว่างข้อมูลที่พบ",
            },
            treatment: {
              title: "กลยุทธ์การรักษา",
              description: "ตัวเลือกการรักษาตามหลักฐาน, ไทม์ไลน์ และการทดลองทางคลินิก",
            },
            toxicity: {
              title: "การจัดการผลข้างเคียง",
              description: "โปรไฟล์ผลข้างเคียงและขั้นตอนเตรียมตัวก่อนเริ่มการรักษา",
            },
            holistic: {
              title: "การดูแลแบบองค์รวม",
              description:
                "กลยุทธ์โภชนาการ, ปฏิกิริยากับอาหารเสริม และประเด็นด้านครอบครัว",
            },
            questions: {
              title: "คำถามสำหรับแพทย์",
              description: "คำถามที่จัดลำดับความสำคัญตามสถานการณ์ของคุณ",
            },
            trials: {
              title: "การทดลองทางคลินิก",
              keyword: "คำค้นสำหรับจับคู่การทดลอง",
              keywordSingular: "คำค้นสำหรับจับคู่การทดลอง",
              keywordPlural: "คำค้นสำหรับจับคู่การทดลอง",
              identified: "พบ",
            },
          },
          disclaimer: {
            title: "📋 รายงานนี้ออกแบบมาเพื่อช่วยให้คุณตัดสินใจได้มั่นใจขึ้น",
            description:
              "การวิเคราะห์เชิงลึกนี้มีเป้าหมายเพื่อช่วยให้คุณเข้าใจการวินิจฉัยและตัวเลือกการรักษาอย่างละเอียด ไม่ได้ทดแทนคำแนะนำทางการแพทย์จากผู้เชี่ยวชาญ โปรดหารือเนื้อหาในรายงานนี้กับทีมแพทย์ก่อนตัดสินใจใด ๆ เกี่ยวกับการรักษา",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "มีแนวโน้มเกี่ยวข้องกับครอบครัว (พันธุกรรม)",
            possiblyFamilial: "อาจเกี่ยวข้องกับครอบครัว",
            likelySporadic: "มีแนวโน้มเกิดแบบประปราย (ไม่ใช่พันธุกรรม)",
          },
          nutritional: {
            title: "โภชนาการแบบแม่นยำ",
            dietaryApproach: "กลยุทธ์อาหาร:",
            specificRecommendations: "คำแนะนำเฉพาะ:",
            supplementInteractions: "ปฏิกิริยากับอาหารเสริม:",
            important: "สำคัญ:",
            supplementWarning:
              "อาหารเสริมบางชนิดอาจรบกวนการรักษา โปรดตรวจสอบรายการนี้ร่วมกับแพทย์มะเร็งก่อนรับประทานอาหารเสริม สมุนไพร หรือวิตามินใด ๆ",
            notAvailable: "ไม่มีข้อมูลกลยุทธ์โภชนาการ",
            table: {
              supplement: "อาหารเสริม",
              interaction: "ปฏิกิริยา",
              recommendation: "คำแนะนำ",
            },
          },
          psychosocial: {
            title: "ประเด็นด้านจิตสังคมและครอบครัว",
            heritableRisk: "การวิเคราะห์ความเสี่ยงทางพันธุกรรม:",
            geneticCounseling: "แนะนำให้ปรึกษาพันธุศาสตร์:",
            geneticCounselingDesc:
              "จากผลการวิเคราะห์ คุณอาจได้รับประโยชน์จากการปรึกษาและการตรวจทางพันธุกรรม ซึ่งช่วยระบุภาวะมะเร็งที่ถ่ายทอดทางพันธุกรรม (เช่น Lynch syndrome หรือการกลายพันธุ์ BRCA) ที่อาจส่งผลต่อการตัดสินใจรักษาและคำแนะนำการคัดกรองสำหรับสมาชิกในครอบครัว",
            caregiver: "สำหรับทีมผู้ดูแลของคุณ:",
          },
        },
        toxicity: {
          matrix: {
            title: "ตารางผลข้างเคียงเฉพาะบุคคล",
            understanding: "ทำความเข้าใจผลข้างเคียง:",
            acuteLabel: "เฉียบพลัน/ทันที:",
            acuteDesc:
              "ผลข้างเคียงที่เกิดระหว่างหรือไม่นานหลังการรักษา (เช่น คลื่นไส้, ปฏิกิริยาจากการให้ยา)",
            cumulativeLabel: "สะสม:",
            cumulativeDesc:
              "ผลข้างเคียงที่แย่ลงหรือสะสมเมื่อได้รับยาซ้ำ ๆ (เช่น ชาปลายมือปลายเท้า, อ่อนเพลีย, โลหิตจาง)",
            longTermLabel: "ระยะยาว/แฝง:",
            longTermDesc:
              "ผลข้างเคียงที่อาจเกิดขึ้นหลังการรักษาหลายเดือนหรือหลายปี (เช่น พิษต่อหัวใจ, มะเร็งทุติยภูมิ)",
            importantNote: "หมายเหตุสำคัญ:",
            importantNoteDesc:
              "ผลข้างเคียงเหล่านี้เชื่อมโยงกับยาที่อยู่ในแผนการรักษาที่เสนอ ไม่ใช่ทุกคนจะมีผลข้างเคียงทั้งหมด ทีมแพทย์จะติดตามอย่างใกล้ชิดและให้การดูแลประคับประคองเพื่อจัดการผลข้างเคียงที่เกิดขึ้น",
          },
          prehab: {
            title: "แผนเตรียมความพร้อมก่อนการรักษา",
            preparing: "การเตรียมตัวก่อนเริ่มการรักษา:",
            preparingDesc:
              "ควรทำสิ่งเหล่านี้ก่อนเริ่มการรักษา เพื่อลดความเสี่ยงและเตรียมร่างกายให้พร้อม โปรดปรึกษาแต่ละข้อกับทีมดูแลของคุณ",
            notAvailable: "ขณะนี้ยังไม่พบคำแนะนำการเตรียมความพร้อมเฉพาะเจาะจง",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "ผังการตัดสินใจการรักษา",
            understanding: "ทำความเข้าใจเส้นทางการรักษา:",
            understandingDesc:
              "แนวทาง NCCN มีแนวทางการรักษาหลายแบบ แต่ละเส้นทางด้านล่างเป็นกลยุทธ์ที่ใช้ได้จริงและมีข้อพิจารณาต่างกัน โปรดปรึกษาแพทย์มะเร็งว่าเส้นทางใดเหมาะกับคุณที่สุด",
            notAvailable:
              "ไม่มีผังการตัดสินใจการรักษา โปรดปรึกษาทางเลือกการรักษากับแพทย์มะเร็ง",
          },
          timeline: {
            title: "ไทม์ไลน์การรักษา",
            phases: "ช่วงของการรักษา:",
            phasesDesc:
              "ไทม์ไลน์นี้แสดงลำดับการดูแลที่คาดหวังและระยะเวลาโดยประมาณของแต่ละช่วง เวลาจริงอาจแตกต่างตามการตอบสนองและผลข้างเคียง",
            notAvailable: "ไม่มีไทม์ไลน์การรักษา",
          },
          trials: {
            title: "การจับคู่การทดลองทางคลินิก",
            howToFind: "วิธีค้นหาการทดลองที่เกี่ยวข้อง:",
            howToFindDescPrefix: "ใช้คำค้นเหล่านี้เพื่อค้นหา ",
            howToFindDescSuffix:
              "หรือสอบถามแพทย์มะเร็งเกี่ยวกับการทดลองที่ตรงกับการกลายพันธุ์ของคุณ",
            keywords: "คำค้น:",
          },
        },
        utils: {
          priority: {
            critical: "วิกฤต",
            important: "สำคัญ",
            helpful: "เป็นประโยชน์",
            unknown: "ไม่ทราบลำดับความสำคัญ",
          },
          urgency: {
            immediate: "ทันที",
            high: "สูง",
            moderate: "ปานกลาง",
            unknown: "ไม่ทราบความเร่งด่วน",
          },
          markerType: {
            prognostic: "พยากรณ์โรค",
            predictive: "ทำนาย",
            both: "ทั้งสอง",
            unknown: "ไม่ทราบชนิดตัวบ่งชี้",
          },
          biomarkerTable: {
            empty: "ไม่พบตัวบ่งชี้ระดับโมเลกุล",
            biomarker: "ไบโอมาร์กเกอร์",
            result: "ผล",
            significance: "ความสำคัญทางคลินิก",
          },
          timeline: {
            notAvailable: "ไม่มีไทม์ไลน์การรักษา",
          },
          treatmentPath: {
            protocol: "โปรโตคอล:",
            mechanism: "กลไก:",
            evidence: "ระดับหลักฐาน:",
            contraindications: "คำเตือนข้อห้ามใช้",
          },
          sideEffectMatrix: {
            empty: "ไม่มีข้อมูลผลข้างเคียง",
            drug: "ยา",
            acute: "เฉียบพลัน (ทันที)",
            cumulative: "สะสม (ตามเวลา)",
            longTerm: "ระยะยาว/แฝง",
          },
          prehab: {
            empty: "ไม่มีคำแนะนำการเตรียมความพร้อม",
            timing: "ช่วงเวลา:",
          },
        },
      },
      common: {
        unknown: "ไม่ทราบ",
      },
      breadcrumb: "แนวทาง",
      pageTitle: "การวิเคราะห์ตามแนวทางมาตรฐาน",
      pageDescription:
        "Polaris แปลงแนวทางปฏิบัติทางคลินิก (เช่น NCCN) ให้เป็นคะแนนที่เข้าใจง่าย ช่วยให้คุณเห็นภาพว่าแผนการรักษาของคุณสอดคล้องกับมาตรฐานแค่ไหน และมีจุดไหนที่ควรติดตามกับแพทย์เพิ่มเติม",
      empty: {
        title: "พร้อมสำหรับการวิเคราะห์",
        description:
          "เมื่อคุณอัปโหลดประวัติการรักษามากขึ้น Polaris จะเปรียบเทียบข้อมูลของคุณกับแนวทางมาตรฐานทางคลินิก และแสดงผลลัพธ์ให้คุณทราบ",
        cta: "อัปโหลดเอกสาร",
      },
      secondOpinion: {
        title: "ความเห็นที่สองจาก AI",
        form: {
          placeholder: "ระบุคำถามหรือข้อกังวลเพิ่มเติม (ไม่บังคับ)",
          generate: "สร้างความเห็นที่สอง",
          generating: "กำลังสร้างความเห็นที่สอง…",
        },
        toasts: {
          draftedTitle: "สร้างความเห็นที่สองเรียบร้อยแล้ว",
          draftedDescription: "เราได้เพิ่มสรุปสำหรับแพทย์ในแนวทางนี้แล้ว",
          errorTitle: "ไม่สามารถสร้างความเห็นที่สองได้",
          errorDescription: "โปรดลองใหม่อีกครั้งในภายหลัง",
        },
        display: {
          draftedAtTemplate: "สร้างเมื่อ {time}",
          recently: "เมื่อสักครู่",
          clinicianOverview: "สรุปทางคลินิก",
          keyFindings: "ผลลัพธ์หลัก",
          concerns: "ข้อกังวล",
          recommendedActions: "ข้อแนะนำ",
          questionsForOncologist: "คำถามสำหรับแพทย์โรคมะเร็ง",
          promptedWithPrefix: "คำสั่งที่ใช้:",
        },
      },
      header: {
        badgePending: "รอการวิเคราะห์",
        updated: "อัปเดตเมื่อ {time}",
        ringAverageLabel: "ความสอดคล้องเฉลี่ย",
        ringAverageCaption: "คะแนนเฉลี่ยทั้งหมด: {avg}/100",
        aligned: "สอดคล้อง",
        partial: "สอดคล้องบางส่วน",
        needsAttention: "ควรพิจารณา",
      },
      howItWorks: {
        title: "การวิเคราะห์ทำงานอย่างไร",
        description:
          "เราเปรียบเทียบการรักษา ตัวชี้วัด และแผนการติดตามผลของคุณกับแนวทางมาตรฐานทางคลินิก คะแนนที่ได้จะแสดงให้เห็นว่าส่วนไหนมาถูกทาง ส่วนไหนยังไม่ครบถ้วน และส่วนไหนที่ควรปรึกษาแพทย์เพิ่มเติม",
        badges: {
          nccn: "อ้างอิง NCCN",
          sourced: "จากเอกสาร",
          readyToShare: "พร้อมแบ่งปัน",
        },
        actions: {
          askAssistant: "ถามผู้ช่วย AI",
          askAssistantToastTitle: "ผู้ช่วยพร้อมแล้ว",
          askAssistantToastDesc:
            "บอกผู้ช่วยว่าต้องการเจาะลึกแนวทางไหน เพื่อร่างประเด็นการสนทนา",
          reviewDocuments: "ดูเอกสารต้นฉบับ",
          restart: "เริ่มวิเคราะห์แนวทางใหม่",
          restartPending: "กำลังเริ่มใหม่…",
          restartToastTitle: "ส่งคำขอเริ่มใหม่แล้ว",
          restartToastDescription:
            "เรากำลังสร้างคะแนน NCCN ใหม่ กรุณารีเฟรชหน้านี้ในอีกสักครู่เพื่อดูผลลัพธ์",
          restartToastErrorTitle: "เริ่มใหม่ล้มเหลว",
          restartToastErrorDescription:
            "ไม่สามารถเริ่มการวิเคราะห์แนวทางใหม่ได้ โปรดลองอีกครั้งหรือติดต่อฝ่ายสนับสนุน",
          analyzeToastTitle: "เริ่มการวิเคราะห์แนวทางแล้ว",
          analyzeToastDescription:
            "กำลังประมวลผลความสอดคล้องกับ NCCN ใหม่ กรุณารีเฟรชหน้าในอีกสักครู่",
          analyzeToastErrorTitle: "เริ่มการวิเคราะห์ไม่สำเร็จ",
          analyzeToastErrorDescription: "โปรดลองใหม่อีกครั้งหรือติดต่อฝ่ายสนับสนุน",
        },
      },
      card: {
        alignmentLabel: "ความสอดคล้องกับแนวทาง",
        updated: "อัปเดตเมื่อ {time}",
        sections: {
          summary: "สรุป",
          recommendations: "คำแนะนำ",
          gaps: "สิ่งที่ต้องแก้ไข",
          education: "ความรู้เพิ่มเติม",
        },
        statusPending: "รอดำเนินการ",
        status: {
          analysisFailed: "การวิเคราะห์ล้มเหลว",
          initializing: "กำลังเริ่มต้น…",
          loadingContext: "กำลังโหลดข้อมูลผู้ป่วย…",
          analyzingCompliance: "กำลังวิเคราะห์ความสอดคล้อง…",
          pending: "รอดำเนินการ…",
        },
        alignmentScore: "คะแนนความสอดคล้อง: {score} / 100",
        noSummary: "ไม่มีสรุป",
      },
      selection: {
        step1Title: "ขั้นตอนที่ 1: เลือกแนวทางการรักษา",
        step1Description:
          "เลือกแนวทางมาตรฐาน NCCN ที่เหมาะสมกับโรคของคุณเพื่อใช้วิเคราะห์",
        getSuggestions: "รับคำแนะนำจาก AI",
        getSuggestionsLoading: "กำลังค้นหาคำแนะนำ…",
        dividerLabel: "หรือ",
        browseAllLabelTemplate: "ดูแนวทางทั้งหมด ({count})",
        previousAnalysesTitle: "ประวัติการวิเคราะห์",
        previousAnalysesAnalyzedTemplate: "วิเคราะห์เมื่อ {time}",
        selectedGuidelineTitle: "แนวทางที่เลือก",
        changeButtonLabel: "เปลี่ยน",
        step2Title: "ขั้นตอนที่ 2: เริ่มการวิเคราะห์",
        step2DescriptionTemplate:
          "เริ่มวิเคราะห์แผนการรักษาของคุณเทียบกับแนวทาง NCCN {guideline}",
        runAnalysis: "▶ เริ่มการวิเคราะห์",
        runAnalysisLoading: "กำลังเริ่มการวิเคราะห์…",
        dialog: {
          title: "แนวทางที่ AI แนะนำ",
          description: "ประมวลผลจากเอกสารการรักษาและประวัติสุขภาพของคุณ",
          analyzing: "กำลังวิเคราะห์ข้อมูล…",
          errorHint: "ลองอัปโหลดเอกสารเพิ่มหรือรอให้การประมวลผลเสร็จสิ้นแล้วลองใหม่อีกครั้ง",
          confidenceLabel: "ความมั่นใจ:",
          select: "เลือก",
          cancel: "ยกเลิก",
          browseAll: "ดูแนวทางทั้งหมด",
          emptyLoading: "กำลังสร้างคำแนะนำจาก AI…",
          emptyNoSuggestions: "ยังไม่มีคำแนะนำ กรุณาอัปโหลดเอกสารทางการแพทย์ก่อน",
          paymentRequiredToast: "กรุณาเติมเครดิตเพื่อใช้งานคำแนะนำจาก AI",
          paymentRequiredMessage: "คุณต้องมีเครดิตเพื่อรับคำแนะนำจาก AI",
          snapshotMissingError:
            "ยังไม่พบเอกสารที่ประมวลผลแล้ว กรุณาอัปโหลดเวชระเบียนและรอให้การประมวลผลเสร็จสิ้น",
          genericError: "ไม่สามารถรับคำแนะนำจาก AI ได้ โปรดลองใหม่อีกครั้ง",
        },
        toasts: {
          guidelineSelectedTemplate: "เลือก: {guideline}",
        },
        languageMismatch: {
          title: "ภาษาการวิเคราะห์ก่อนหน้าไม่ตรงกับบัญชีของคุณอีกต่อไป",
          description:
            "ภาษาบัญชีคือแหล่งข้อมูลจริงเพียงแหล่งเดียว งาน/การวิเคราะห์แนวทางเดิมบางรายการถูกสร้างด้วยภาษาอื่น จึงถูกซ่อนไว้ที่นี่",
          regenerateButton: "สร้างใหม่ด้วยภาษาบัญชี",
          selectHint:
            "เลือกแนวทาง แล้วรันวิเคราะห์ใหม่เพื่ออัปเดตผลลัพธ์เป็นภาษาบัญชีปัจจุบันของคุณ",
        },
        creditsRequired: {
          title: "ต้องใช้เครดิต",
          descriptionTemplate:
            "คุณมีเครดิตไม่เพียงพอสำหรับการวิเคราะห์นี้ แต่ละการวิเคราะห์ใช้ {credits} เครดิต",
          button: "ซื้อเครดิต",
        },
        allGuidelines: {
          title: "แนวทาง NCCN ทั้งหมด",
          description: "เลือกแนวทางที่ตรงกับอาการของคุณที่สุด",
        },
      },
      analysis: {
        inProgressTitle: "กำลังวิเคราะห์",
        inProgressDescriptionFallback: "กำลังประมวลผลการวิเคราะห์แนวทางของคุณ…",
        reportTitle: "รายงานกลยุทธ์ 360 องศา",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "ไม่ใช่คำแนะนำทางการแพทย์",
          disclaimerDescription:
            "ข้อมูลนี้มีไว้เพื่อการให้ข้อมูลเท่านั้น อาจไม่ครบถ้วนหากมีเวชระเบียนขาดหาย และไม่สามารถทดแทนการดูแลทางการแพทย์ได้",
          summaryTitle: "สิ่งที่รายงานนี้บอก",
          summaryDescription: "ภาพรวมสั้น ๆ จากเวชระเบียนที่คุณอัปโหลด",
          nextStepsTitle: "ทำอะไรต่อไป",
          nextStepsDescription:
            "ประเด็นสนทนาบางส่วนเพื่อช่วยให้คุณเตรียมตัวสำหรับการพบแพทย์ครั้งถัดไป",
          nextStepsBringToVisit: "นำสิ่งนี้ไปในนัดครั้งถัดไปและทบทวนร่วมกับแพทย์ของคุณ",
          nextStepsUseQuestions: "ใช้คำถามด้านล่างเพื่อช่วยนำการสนทนา",
          missingInfoTitle: "ข้อมูลที่ขาดหายและอาจสำคัญ",
          missingInfoNone: "ไม่มีการระบุการตรวจที่ขาดหายในรายงานนี้",
          openClinicalDetails: "เปิดรายละเอียดทางคลินิก",
          showClinicalDetails: "แสดงรายละเอียดทางคลินิก",
          hideClinicalDetails: "ซ่อนรายละเอียดทางคลินิก",
          clinicalDetailsTitle: "รายละเอียดทางคลินิก (ไม่บังคับ)",
          clinicalDetailsDescription:
            "ส่วนรายละเอียดที่คุณสามารถทบทวนร่วมกับทีมดูแลของคุณ",
          questionsTitle: "คำถามเพื่อถามแพทย์ของคุณ",
          questionsDescription: "คำถามหลักที่ดึงมาจากรายงานนี้",
          questionsEmpty:
            "ไม่มีการสร้างคำถามเฉพาะเจาะจง เพิ่มเวชระเบียนเพิ่มเติมแล้วลองอีกครั้ง หรือถามแพทย์ของคุณว่าควรโฟกัสอะไรต่อไป",
          viewAllQuestions: "ดูคำถามทั้งหมด",
        },
        actions: {
          copyFullReport: "คัดลอกรายงานทั้งหมด",
          printReport: "พิมพ์รายงาน",
        },
        toasts: {
          copied: "คัดลอกรายงานไปยังคลิปบอร์ดแล้ว",
          copyFailed: "คัดลอกรายงานไม่สำเร็จ",
        },
        rerunButton: "🔄 วิเคราะห์อีกครั้ง",
        tabs: {
          overview: "ภาพรวม",
          diagnosis: "การวินิจฉัย",
          treatment: "การรักษา",
          toxicity: "ความปลอดภัย",
          holistic: "การใช้ชีวิต",
          questions: "คำถาม",
        },
        legacyBannerTitle: "พบรูปแบบรายงานเวอร์ชันเก่า",
        legacyBannerDescription:
          'รายงานนี้สร้างด้วยระบบเวอร์ชันเก่า คลิก "วิเคราะห์อีกครั้ง" เพื่ออัปเกรดเป็นรายงาน 360 องศา ที่ครบถ้วนและละเอียดกว่าเดิม',
        legacyBannerUpgradeButton: "อัปเกรดเป็นรายงานฉบับสมบูรณ์",
      },
      progress: {
        title: "กำลังวิเคราะห์แนวทาง",
        stageLabel: "สถานะการทำงาน",
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "โดยปกติใช้เวลา 30-60 วินาที",
        takingLonger: "ใช้เวลานานกว่าปกติเล็กน้อย โปรดรอสักครู่…",
        canLeave: "ระบบกำลังทำงาน คุณสามารถออกจากหน้านี้แล้วกลับมาดูภายหลังได้",
        retryAttemptTemplate: "พยายามครั้งที่ {current} จาก {max}",
        stages: {
          queued: {
            title: "รอคิว",
            description: "การวิเคราะห์ของคุณจะเริ่มในอีกสักครู่…",
          },
          preparing: {
            title: "เตรียมข้อมูล",
            description: "กำลังรวบรวมประวัติการรักษาและข้อมูลผู้ป่วย…",
          },
          analyzing: {
            title: "กำลังวิเคราะห์",
            description: "กำลังเทียบข้อมูลการรักษากับแนวทางมาตรฐาน NCCN…",
          },
          completed: {
            title: "เสร็จสิ้น",
            description: "รายงานกลยุทธ์ 360 องศาของคุณพร้อมแล้ว",
          },
          failed: {
            title: "ล้มเหลว",
            description: "ไม่สามารถวิเคราะห์ได้สำเร็จ โปรดลองใหม่อีกครั้ง",
          },
        },
        errors: {
          generic:
            "การวิเคราะห์ล้มเหลว โปรดลองใหม่อีกครั้ง หรือติดต่อฝ่ายสนับสนุนหากยังพบปัญหา",
        },
        progressAriaLabel: "ความคืบหน้าการวิเคราะห์",
      },
      printHeader: {
        title: "รายงานการวิเคราะห์แนวทางการรักษา Polaris",
        subtitle: "การวิเคราะห์ความสอดคล้องกับแนวทางการรักษาตามมาตรฐาน NCCN",
      },
      mobileSummary: {
        text: "การวิเคราะห์เวชระเบียนของคุณเทียบกับแนวทางการรักษามาตรฐานด้วย AI เพื่อระบุแนวทางการปรับปรุง",
        nextStep: "เริ่มการวิเคราะห์",
      },
    },
    secondOpinionPage: {
      breadcrumb: "ความเห็นที่สอง",
      metaTitle: "ความเห็นที่สองอย่างเป็นกลาง",
      title: "ความเห็นที่สองอย่างเป็นกลาง",
      description:
        "ขอรับความเห็นที่สองที่ตรงไปตรงมาโดยอิงจากแนวทาง NCCN เพื่อประเมินความแม่นยำของการวินิจฉัย ค้นหา 'ช่องว่าง' ของการรักษา และสรุปขั้นตอนถัดไปที่เหมาะสมที่สุดสำหรับคุณ",
      languageMismatch: {
        title: "ภาษาการวิเคราะห์ก่อนหน้าไม่ตรงกับบัญชีของคุณอีกต่อไป",
        description:
          "ภาษาบัญชีคือแหล่งข้อมูลจริงเพียงแหล่งเดียว การวิเคราะห์แนวทาง/ความเห็นที่สองเดิมบางรายการถูกสร้างด้วยภาษาอื่น จึงถูกซ่อนไว้ที่นี่",
        regenerateButton: "ไปที่แนวทางเพื่อสร้างใหม่",
      },
      reportActions: {
        copyFullReport: "คัดลอกรายงานทั้งหมด",
        printReport: "พิมพ์รายงาน",
      },
      emptyTitle: "ยังไม่มีผลการวิเคราะห์แนวทาง",
      emptyDescription: "กรุณารันการวิเคราะห์แนวทางก่อน เพื่อใช้งานฟีเจอร์ความเห็นที่สอง",
      section: {
        latestAnalysisTemplate: "วิเคราะห์ล่าสุดเมื่อ {time}",
        generatedTemplate: "สร้างเมื่อ {time}",
        unknownTime: "ไม่ทราบ",
        carePlanLabel: "แผนการรักษาของคุณ",
        currentPlanDescription:
          "เราใช้บริบทการรักษาล่าสุดของคุณโดยอัตโนมัติ ไม่จำเป็นต้องเลือกแนวทาง",
        latestRecordsTitle: "ใช้ประวัติการรักษาล่าสุดของคุณ ไม่ต้องวิเคราะห์ล่วงหน้า",
        latestRecordsSubtitle: "เชื่อมโยงกับประวัติล่าสุดของคุณโดยอัตโนมัติ",
        viewDefaultQuestions: "ดูคำถามเริ่มต้น",
        cardTitle: "ความเห็นที่สองอย่างเป็นกลาง",
        noReportData: "ไม่มีข้อมูลรายงาน",
        inProgressTitle: "กำลังสร้างความเห็นที่สอง",
        inProgressDescriptionFallback: "กำลังประมวลผลความเห็นที่สองของคุณ…",
        summaryHeading: "สรุปแนวทาง",
        defaultQuestionsHeading: "คำถามทางคลินิกเบื้องต้น",
        defaultQuestionsIntro: "ความเห็นที่สองฉบับสมบูรณ์จะตอบคำถามเหล่านี้ให้อัตโนมัติ:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "ความมั่นใจในการวินิจฉัย:",
            description: "มีขั้นตอนการวินิจฉัยใดที่ขาดหายไป หรือควรมีการตรวจเพิ่มเติมหรือไม่?",
          },
          treatment: {
            title: "ความสอดคล้องของการรักษา:",
            description:
              "แผนการรักษาปัจจุบันตรงตามแนวทาง NCCN ล่าสุดและหลักฐานทางคลินิกหรือไม่?",
          },
          alternatives: {
            title: "ทางเลือกการรักษาอื่น ๆ:",
            description:
              "มีการรักษาทางเลือกหรือการทดลองทางคลินิกที่ควรพิจารณาเพิ่มเติมหรือไม่?",
          },
          biomarkers: {
            title: "โอกาสจากตัวชี้วัดทางชีวภาพ:",
            description:
              "จากผลตัวชี้วัดที่มี มีการรักษาแบบมุ่งเป้า (Targeted Therapy) หรือการแพทย์แม่นยำที่เหมาะสมหรือไม่?",
          },
          gaps: {
            title: "ช่องว่างที่สำคัญ:",
            description:
              "ขั้นตอนถัดไปที่สำคัญที่สุด หรือข้อมูลที่ยังขาดหายไปและควรได้รับการแก้ไขคืออะไร?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "ไม่ใช่คำแนะนำทางการแพทย์",
        disclaimerDescription:
          "ข้อมูลนี้มีไว้เพื่อการให้ข้อมูลเท่านั้น อาจไม่ครบถ้วนหากมีเวชระเบียนขาดหาย และไม่สามารถทดแทนการดูแลทางการแพทย์ได้",
        summaryTitle: "สิ่งที่รายงานนี้บอก",
        summaryDescription: "ภาพรวมสั้น ๆ จากเวชระเบียนของคุณ",
        keyTakeawaysTitle: "ประเด็นสำคัญ",
        nextStepsTitle: "ทำอะไรต่อไป",
        nextStepsDescription:
          "ขั้นตอนถัดไปที่แนะนำบางส่วนที่คุณสามารถทบทวนร่วมกับแพทย์ของคุณ",
        actionsEmpty: "ไม่มีการระบุขั้นตอนถัดไปอย่างเฉพาะเจาะจงในรายงานนี้",
        viewActionPlan: "ดูแผนปฏิบัติการฉบับเต็ม",
        questionsTitle: "คำถามเพื่อถามแพทย์ของคุณ",
        questionsDescription: "คำถามหลักที่ดึงมาจากรายงานนี้",
        questionsEmpty:
          "ไม่มีการสร้างคำถามเฉพาะเจาะจง เพิ่มเวชระเบียนเพิ่มเติมแล้วลองอีกครั้ง หรือถามแพทย์ของคุณว่าควรโฟกัสอะไรต่อไป",
        viewAllQuestions: "ดูคำถามทั้งหมด",
        showClinicalDetails: "แสดงรายละเอียดทางคลินิก",
        hideClinicalDetails: "ซ่อนรายละเอียดทางคลินิก",
        clinicalDetailsTitle: "รายละเอียดทางคลินิก (ไม่บังคับ)",
        clinicalDetailsDescription: "ส่วนรายละเอียดที่คุณสามารถทบทวนร่วมกับทีมดูแลของคุณ",
      },
      tabs: {
        overview: "ภาพรวม",
        diagnosis: "การวินิจฉัย",
        treatment: "การรักษา",
        critical: "ประเด็นวิกฤต",
        actions: "การดำเนินการ",
        candid: "ความเห็นตรงไปตรงมา",
      },
      report: {
        fallback: {
          executiveSummary:
            "ไม่สามารถโหลดรายละเอียดทั้งหมดของความเห็นที่สองนี้ได้ โปรดรันการวิเคราะห์ใหม่หากต้องการข้อมูลล่าสุด",
          diagnosticCertaintyExplanation:
            "ไม่มีรายละเอียดเกี่ยวกับความมั่นใจในการวินิจฉัยในรายงานนี้",
          diagnosticQuality: "ไม่มีบันทึกเกี่ยวกับคุณภาพการวินิจฉัย",
          treatmentAssessment: "ไม่มีรายละเอียดการประเมินการรักษาในรายงานนี้",
          alignmentWithStandards: "ไม่มีการระบุความสอดคล้องกับมาตรฐาน",
          candidAssessment: "ไม่มีการประเมินแบบตรงไปตรงมา",
        },
        badges: {
          severity: {
            critical: "วิกฤต",
            high: "สูง",
            moderate: "ปานกลาง",
          },
          priority: {
            critical: "วิกฤต",
            important: "สำคัญ",
            helpful: "มีประโยชน์",
          },
          urgency: {
            immediate: "ทันที",
            high: "สูง",
            moderate: "ปานกลาง",
            routine: "ปกติ",
          },
          confidence: {
            high: "ความมั่นใจสูง",
            moderate: "ความมั่นใจปานกลาง",
            low: "ความมั่นใจต่ำ",
          },
        },
        likelihood: {
          unknown: "ไม่ทราบ",
        },
        executiveSummary: {
          headerTitle: "ความเห็นที่สองที่เป็นอิสระ",
          labels: {
            overallConfidence: "ความมั่นใจโดยรวม:",
            diagnosticCertainty: "ความแน่นอนในการวินิจฉัย:",
          },
          sections: {
            executiveSummaryTitle: "บทสรุปผู้บริหาร",
            keyTakeawaysTitle: "ประเด็นสำคัญ",
            reportContainsTitle: "เนื้อหาในรายงานนี้",
            diagnosticReviewTitle: "การทบทวนการวินิจฉัย",
            treatmentOptionsTitle: "ทางเลือกการรักษา",
            criticalIssuesTitle: "ประเด็นวิกฤต",
            actionableGuidanceTitle: "คำแนะนำที่นำไปปฏิบัติได้",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} การวินิจฉัยแยกโรค, {tests} การทดสอบที่แนะนำ",
            treatmentTemplate:
              "{alternatives} ทางเลือกการรักษา, {trials} การจับคู่การทดลองทางคลินิก",
            criticalTemplate:
              "{redFlags} สัญญาณเตือนที่พบ, {gaps} ช่องว่างในการดูแลที่บันทึกไว้",
            actionableTemplate:
              "{questions} คำถามสำหรับแพทย์โรคชะเร็ง, {actions} การดำเนินการของผู้ป่วย",
          },
          disclaimer: {
            title: "📋 นี่คือความเห็นที่สองที่เป็นอิสระ",
            description:
              "การวิเคราะห์นี้ให้มุมมองทางคลินิกที่เป็นอิสระและสดใหม่เกี่ยวกับกรณีของคุณ ออกแบบมาเพื่อช่วยให้คุณถามคำถามได้ดีขึ้นและตัดสินใจได้อย่างรอบคอบมากขึ้นร่วมกับทีมแพทย์โรคชะเร็งของคุณ ควรปรึกษาเนื้อหาในรายงานนี้กับแพทย์ของคุณเสมอก่อนทำการเปลี่ยนแปลงการรักษา",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "ความแน่นอนสูง",
            moderate: "ความแน่นอนปานกลาง",
            needsVerification: "ต้องได้รับการตรวจสอบ",
            unavailable: "ไม่มีการประเมิน",
          },
          titles: {
            certaintyAssessment: "การประเมินความแน่นอนในการวินิจฉัย",
            differentialDiagnoses: "การวินิจฉัยแยกโรค",
            recommendedTests: "การทดสอบเพิ่มเติมที่แนะนำ",
            summary: "สรุปการประเมินการวินิจฉัย",
          },
          labels: {
            assessment: "การประเมิน:",
            confidence: "ระดับความมั่นใจ:",
            explanation: "คำอธิบาย:",
            diagnosticDataQuality: "คุณภาพข้อมูลการวินิจฉัย:",
          },
          differentialDiagnoses: {
            calloutTitle: "ทำความเข้าใจการวินิจฉัยแยกโรค:",
            calloutDescription:
              "เหล่านี้คือภาวะทางเลือกที่อาจอธิบายอาการหรือผลการตรวจของคุณได้ ความเป็นไปได้บ่งบอกถึงความน่าจะเป็นของแต่ละทางเลือกตามข้อมูลที่มีอยู่ ควรปรึกษาเรื่องเหล่านี้กับแพทย์โรคชะเร็งของคุณหากคุณมีความกังวล",
            empty: "ไม่พบการวินิจฉัยทางเลือก",
            columns: {
              condition: "ภาวะ",
              clinicalReasoning: "เหตุผลทางคลินิก",
            },
          },
          recommendedTests: {
            calloutTitle: "ทำไมการทดสอบเพิ่มเติมจึงสำคัญ:",
            calloutDescription:
              "การทดสอบเหล่านี้อาจช่วยเพิ่มความแน่นอนในการวินิจฉัย ช่วยในการเลือกการรักษา หรือแยกการวินิจฉัยทางเลือกออกไป การทดสอบจะเรียงลำดับตามความเร่งด่วน ควรปรึกษาแพทย์โรคชะเร็งของคุณว่าการทดสอบใดเหมาะสมกับสถานการณ์ของคุณ",
            empty: "ขณะนี้ยังไม่มีการทดสอบเพิ่มเติมที่แนะนำ",
            columns: {
              test: "การทดสอบ",
              whyItHelps: "ช่วยได้อย่างไร",
            },
          },
          summary: {
            goodTitle: "✓ รากฐานการวินิจฉัยที่แข็งแกร่ง",
            goodDescription:
              "การวินิจฉัยดูเหมือนจะมีความแน่นอนสูงตามข้อมูลที่มีอยู่ ไม่พบการวินิจฉัยทางเลือกที่สำคัญหรือช่องว่างในการทดสอบเพิ่มเติม",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "การประเมินแนวทางการรักษาในปัจจุบัน",
            alternativeOptions: "ทางเลือกการรักษาอื่น ๆ",
            clinicalTrials: "โอกาสในการทดลองทางคลินิก",
            emergingTherapies: "การรักษาแบบใหม่ (Emerging Therapies)",
            summary: "สรุปการประเมินการรักษา",
          },
          labels: {
            assessment: "การประเมิน:",
            alignmentWithStandards: "ความสอดคล้องกับมาตรฐาน:",
            evidence: "หลักฐาน:",
            rationale: "เหตุผล:",
            tradeoffs: "ข้อดีข้อเสีย (Tradeoffs):",
            relevantBiomarkers: "สารบ่งชี้ทางชีวภาพที่เกี่ยวข้อง:",
            searchKeywords: "คำค้นหาสำหรับ ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "ทำความเข้าใจทางเลือกการรักษาอื่น ๆ:",
            calloutDescription:
              "เหล่านี้คือทางเลือกการรักษาตามหลักฐานเชิงประจักษ์ที่ควรพิจารณาตามกรณีเฉพาะของคุณ แต่ละรายการประกอบด้วยระดับของหลักฐาน (ความน่าเชื่อถือของข้อมูลสนับสนุน) และหมวดหมู่ NCCN (ถ้ามี) ปรึกษาทางเลือกเหล่านี้กับแพทย์โรคชะเร็งของคุณเพื่อทำความเข้าใจว่าทางเลือกใดอาจเหมาะสมกับคุณ",
          },
          clinicalTrials: {
            calloutTitle: "วิธีการค้นหาการทดลองที่เกี่ยวข้อง:",
            calloutBeforeLink: "ใช้คำค้นหาที่ให้ไว้เพื่อค้นหาใน",
            calloutAfterLink:
              "หรือปรึกษากับแพทย์โรคชะเร็งของคุณเกี่ยวกับการทดลองที่ตรงกับโปรไฟล์สารบ่งชี้ทางชีวภาพของคุณ การทดลองทางคลินิกสามารถช่วยให้เข้าถึงการรักษาที่ทันสมัยซึ่งยังไม่มีจำหน่ายทั่วไป",
          },
          emergingTherapies: {
            calloutTitle: "เกี่ยวกับการรักษาแบบใหม่:",
            calloutDescription:
              "เหล่านี้คือการรักษาใหม่ ๆ ที่กำลังพัฒนาและมีแนวโน้มที่ดีสำหรับสภาวะของคุณ แม้ว่าจะยังไม่ใช่มาตรฐานการรักษาในปัจจุบัน แต่อาจมีให้ใช้ผ่านการทดลองทางคลินิกหรือโปรแกรมการใช้ยาในกรณีพิเศษ (Compassionate Use) ควรปรึกษาแพทย์ของคุณว่าสิ่งเหล่านี้อาจเกี่ยวข้องกับสถานการณ์ของคุณหรือไม่",
          },
          summary: {
            goodTitle: "✓ แนวทางปัจจุบันดูเหมือนจะเหมาะสมที่สุด",
            goodDescription:
              "จากหลักฐานในปัจจุบันและกรณีเฉพาะของคุณ ไม่พบทางเลือกการรักษาที่สำคัญหรือโอกาสในการทดลองทางคลินิกที่จะปรับปรุงแนวทางปัจจุบันได้อย่างชัดเจน ซึ่งแสดงให้เห็นว่าแผนการรักษาสอดคล้องกับแนวทางปฏิบัติที่ดีที่สุด",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "คัดลอกไปยังคลิปบอร์ดแล้ว",
            questionCopiedDescription: "คัดลอกคำถามแล้ว",
            allCopiedDescription: "คัดลอกคำถามทั้งหมดแล้ว",
          },
          clipboard: {
            headerTitle: "คำถามสำหรับแพทย์โรคชะเร็งของฉัน (จากรายงานความเห็นที่สอง)",
            contextLabel: "บริบท:",
            priorityLabels: {
              critical: "วิกฤต",
              important: "สำคัญ",
              helpful: "มีประโยชน์",
            },
          },
          questions: {
            title: "คำถามสำหรับแพทย์ของคุณ",
            calloutTitle: "วิธีการใช้คำถามเหล่านี้:",
            calloutDescription:
              "คำถามเหล่านี้ได้รับการปรับให้เหมาะกับสถานการณ์เฉพาะของคุณและเรียงลำดับตามความสำคัญทางคลินิก คำถามวิกฤตอาจส่งผลต่อการตัดสินใจรักษาได้ทันที ในขณะที่คำถามสำคัญช่วยให้กลยุทธ์ชัดเจนขึ้น และคำถามที่มีประโยชน์ช่วยให้เข้าใจมากขึ้น คัดลอกคำถามแต่ละข้อหรือรายการทั้งหมดเพื่อนำไปใช้ในการนัดหมายครั้งต่อไปของคุณ",
            copyAll: "คัดลอกคำถามทั้งหมด",
            whyThisMatters: "ทำไมสิ่งนี้จึงสำคัญ:",
            copyQuestion: "คัดลอกคำถาม",
          },
          patientActions: {
            title: "การดำเนินการของผู้ป่วยที่แนะนำ",
            calloutTitle: "การลงมือปฏิบัติ:",
            calloutDescription:
              "เหล่านี้คือขั้นตอนที่เป็นรูปธรรมที่คุณสามารถทำได้เพื่อเพิ่มประสิทธิภาพในการดูแลของคุณ การดำเนินการจะเรียงลำดับตามความเร่งด่วน (ทันที = ภายในไม่กี่วัน, สูง = ภายใน 1-2 สัปดาห์, ปานกลาง = การนัดหมายครั้งต่อไป, ปกติ = ระยะยาว) ทำเครื่องหมายที่ช่องเมื่อคุณดำเนินการเสร็จสิ้น",
          },
          prep: {
            title: "การเตรียมตัวสำหรับการนัดหมายครั้งต่อไป",
            tipsTitle: "เคล็ดลับสำหรับการสนทนาที่มีประสิทธิภาพ:",
            items: {
              shareTitle: "แชร์รายงานนี้:",
              shareDescription:
                "นำสำเนาความเห็นที่สองนี้ (หรือแชร์ในรูปแบบดิจิทัล) ให้กับแพทย์โรคชะเร็งของคุณก่อนหรือระหว่างการนัดหมาย",
              startTitle: "เริ่มด้วยคำถามวิกฤต:",
              startDescription: "ตอบคำถามที่มีลำดับความสำคัญสูงก่อนในกรณีที่เวลามีน้อย",
              notesTitle: "จดบันทึก:",
              notesDescription:
                "จด (หรือบันทึกเสียงหากได้รับอนุญาต) คำตอบของแพทย์เพื่อนำมาทบทวนภายหลัง",
              clarifyTitle: "ขอความกระจ่าง:",
              clarifyDescription:
                "หากคำตอบไม่ชัดเจน ให้ขอให้แพทย์อธิบายด้วยคำศัพท์ที่เข้าใจง่ายขึ้นหรือจัดหาแหล่งข้อมูลเพิ่มเติม",
              timeTitle: "ขอเวลาตัดสินใจ:",
              timeDescription:
                "หากมีการหารือเกี่ยวกับการเปลี่ยนแปลงการรักษาที่สำคัญ คุณสามารถขอเวลาคิดหรือหาข้อมูลเพิ่มเติมได้",
            },
          },
          whyLabel: "ทำไม: ",
        },
        criticalIssues: {
          noIssues: {
            title: "การประเมินการดูแล",
            goodTitle: "✓ ไม่พบประเด็นวิกฤต",
            goodDescription:
              "ไม่พบสัญญาณเตือนที่สำคัญหรือช่องว่างวิกฤตในแนวทางการดูแลปัจจุบัน ซึ่งแสดงว่าการดูแลได้รับการจัดการอย่างเหมาะสมตามข้อมูลที่มีอยู่",
          },
          redFlags: {
            title: "สัญญาณเตือน (Red Flags)",
            calloutTitle: "ทำความเข้าใจสัญญาณเตือน:",
            calloutDescription:
              "เหล่านี้คือรูปแบบหรือปัญหาที่น่ากังวลซึ่งต้องได้รับการดูแลทันที สัญญาณเตือนจะเรียงลำดับตามความรุนแรง (วิกฤต → สูง → ปานกลาง) ควรหารือเกี่ยวกับประเด็นเหล่านี้กับแพทย์โรคชะเร็งของคุณโดยเร็วที่สุด",
          },
          gaps: {
            title: "ช่องว่างในการดูแล",
            calloutTitle: "เกี่ยวกับช่องว่างในการดูแล:",
            calloutDescription:
              "เหล่านี้คือองค์ประกอบของการดูแลมาตรฐานที่ดูเหมือนจะขาดหายไปหรือไม่ครบถ้วนตามข้อมูลที่มีอยู่ ช่องว่างจะเรียงลำดับตามความเร่งด่วน (ทันที → สูง → ปานกลาง → ปกติ) การแก้ไขช่องว่างเหล่านี้อาจช่วยปรับปรุงผลลัพธ์หรือคุณภาพการดูแล",
            potentialImpactLabel: "ผลกระทบที่อาจเกิดขึ้น:",
          },
          guidance: {
            title: "วิธีการแก้ไขปัญหาเหล่านี้",
            recommendedNextSteps: "ขั้นตอนถัดไปที่แนะนำ:",
            steps: {
              reviewTitle: "ทบทวนกับแพทย์โรคชะเร็งของคุณ:",
              reviewDescription:
                "แชร์รายงานความเห็นที่สองนี้กับทีมดูแลของคุณ ขอให้พวกเขาแก้ไขสัญญาณเตือนและช่องว่างที่พบแต่ละรายการ",
              prioritizeTitle: "จัดลำดับตามความรุนแรง/ความเร่งด่วน:",
              prioritizeDescription:
                "มุ่งเน้นไปที่ประเด็นวิกฤต/ทันทีก่อน จากนั้นจึงดำเนินการตามรายการที่มีลำดับความสำคัญสูง",
              documentTitle: "จดบันทึกคำตอบ:",
              documentDescription:
                "จดบันทึกว่าแพทย์โรคชะเร็งของคุณจัดการกับแต่ละข้อกังวลอย่างไร หากคำอธิบายไม่ชัดเจน ให้ขอคำชี้แจง",
              considerTitle: "พิจารณาขอความเห็นที่สองจากแพทย์โดยตรง:",
              considerDescription:
                "หากคุณมีความกังวลเกี่ยวกับวิธีการจัดการปัญหา คุณอาจต้องการปรึกษาแพทย์โรคชะเร็งคนอื่นด้วยตนเอง",
            },
          },
        },
        candidAssessment: {
          title: "การประเมินแบบเปิดเผย",
          calloutTitle: "ส่วนนี้ให้อะไรบ้าง:",
          calloutDescription:
            "นี่คือการประเมินสถานการณ์ของคุณแบบตรงไปตรงมาและซื่อสัตย์ ราวกับว่าคุณเป็นสมาชิกในครอบครัวของแพทย์โรคชะเร็งที่ให้ความเห็นที่สองนี้ โดยเป็นการสรุปข้อค้นพบทั้งหมดให้เป็นคำแนะนำที่นำไปใช้ได้จริงและตรงไปตรงมาเกี่ยวกับจุดแข็งในแนวทางปัจจุบันของคุณและประเด็นที่น่ากังวล",
          quickReference: {
            title: "ข้อมูลอ้างอิงด่วน: จุดที่ควรให้ความสำคัญ",
            items: {
              onlyOne: {
                title: "หากคุณมีเวลาทบทวนเพียงส่วนเดียว:",
                prefix: "เริ่มจากแท็บ",
                suffix: "เพื่อระบุสัญญาณเตือนหรือช่องว่างที่ต้องได้รับการดูแลทันที",
              },
              doctorVisit: {
                title: "หากคุณกำลังเตรียมตัวไปพบแพทย์:",
                prefix: "ให้ความสำคัญกับแท็บ",
                suffix:
                  "ซึ่งประกอบด้วยคำถามที่จัดลำดับความสำคัญและฟีเจอร์คัดลอกไปยังคลิปบอร์ดเพื่อความสะดวกในการเตรียมตัว",
              },
              treatmentOptions: {
                title: "หากคุณต้องการสำรวจทางเลือกการรักษา:",
                prefix: "ตรวจสอบแท็บ",
                suffix:
                  "สำหรับทางเลือกตามหลักฐานเชิงประจักษ์ การทดลองทางคลินิก และการรักษาแบบใหม่ที่เกี่ยวข้องกับกรณีของคุณ",
              },
              diagnosisConcerns: {
                title: "หากคุณมีความกังวลเกี่ยวกับการวินิจฉัย:",
                prefix: "ตรวจสอบแท็บ",
                suffix:
                  "สำหรับการประเมินความแน่นอนในการวินิจฉัย การวินิจฉัยแยกโรค และการทดสอบเพิ่มเติมที่แนะนำ",
              },
            },
          },
          reminders: {
            title: "คำเตือนที่สำคัญ",
            disclaimerTitle: "นี่คือความเห็นที่สอง ไม่ใช่การทดแทนทีมดูแลของคุณ",
            disclaimerDescription:
              "การวิเคราะห์นี้อ้างอิงจากเอกสารที่มีอยู่และแนวทางทางคลินิกมาตรฐาน แพทย์โรคชะเร็งของคุณมีบริบทเพิ่มเติมเกี่ยวกับกรณีของคุณ (สถานะการปฏิบัติงาน, โรคประจำตัว, ความชอบส่วนตัว, ปัจจัยด้านโลจิสติกส์) ซึ่งส่งผลต่อการตัดสินใจรักษา ใช้รายงานนี้เป็นเครื่องมือในการสนทนา ไม่ใช่คำแนะนำทางการแพทย์ที่ถือเป็นที่สิ้นสุด",
            nextSteps: "ขั้นตอนถัดไป:",
            items: {
              share: "แชร์รายงานนี้กับแพทย์โรคชะเร็งและทีมดูแลของคุณ",
              discuss: "หารือเกี่ยวกับความแตกต่างระหว่างการประเมินนี้และแผนปัจจุบันของคุณ",
              ask: "ขอให้แพทย์ของคุณแก้ไขข้อกังวลหรือช่องว่างที่ระบุไว้อย่างเจาะจง",
              consider:
                "หากคุณยังไม่แน่ใจ ให้พิจารณาขอความเห็นที่สองด้วยตนเองกับแพทย์โรคชะเร็งท่านอื่น",
              remember: "จำไว้ว่า: เป็นสิทธิ์ของคุณที่จะเข้าใจการรักษาและถามคำถาม",
            },
          },
        },
      },
      credits: {
        reserveError:
          "กรุณาเติมเครดิตเพื่อดำเนินการต่อ เราไม่สามารถจองเครดิตสำหรับคำขอนี้ได้",
        creditsRequiredTitle: "ต้องใช้เครดิต",
        notEnoughCredits: "เครดิตไม่เพียงพอ การวิเคราะห์แต่ละครั้งใช้ {credits} เครดิต",
        couldNotReserve:
          "เราไม่สามารถจองเครดิตสำหรับคำขอนี้ได้ กรุณาเติมเครดิตแล้วลองอีกครั้ง",
        availableBalance: "เครดิตคงเหลือ {balance} เครดิต",
        freeTrialRemaining:
          "เหลือการใช้งานฟรี {remaining} ครั้ง ({total} เครดิตทดลองฟรี)",
        purchaseButton: "ซื้อเครดิต",
      },
      form: {
        summaryToggleLabel: "เพิ่มคำถามที่ต้องการเน้นเป็นพิเศษ (ไม่บังคับ)",
        questionLabel: "คำถามของคุณ",
        counterTemplate: "{count} / 500 ตัวอักษร",
        placeholder:
          "เช่น จากผลสแกนล่าสุด เราควรพิจารณาเปลี่ยนสูตรยาเป็นแบบผสมผสานหรือไม่?",
        helper: "คำถามนี้จะถูกนำไปหาคำตอบเพิ่มเติมจากคำถามมาตรฐานด้านบน",
        refreshingHelper: "กำลังรีเฟรชความเห็นที่สองของคุณ—โดยปกติ 2–5 นาที",
        submitLabel: "ขอความเห็นที่สอง",
        submitQueuedLabel: "อยู่ในคิว",
        queuedHelper: "เราจะแจ้งให้ทราบเมื่อรายงานพร้อม (ปกติใช้เวลา 2–5 นาที)",
      },
      list: {
        noOpinionYet: "ยังไม่มีความเห็นที่สองสำหรับแนวทางนี้",
      },
      toasts: {
        queuedTitle: "ส่งคำขอความเห็นที่สองเรียบร้อยแล้ว",
        queuedDescriptionTemplate: "ข้อมูลสำหรับ {guideline} จะได้รับการอัปเดตในไม่ช้า",
        errorTitle: "ไม่สามารถส่งคำขอความเห็นที่สองได้",
        alreadyLatest: "รายงานล่าสุดตรงกับข้อมูลปัจจุบันแล้ว",
        paymentRequired: "กรุณาเติมเครดิตเพื่อขอความเห็นที่สอง",
        copied: "คัดลอกรายงานไปยังคลิปบอร์ดแล้ว",
        copyFailed: "คัดลอกรายงานไม่สำเร็จ",
      },
      statuses: {
        queued: "รอคิว",
        processing: "กำลังประมวลผล",
        completed: "เสร็จสมบูรณ์",
        failed: "ล้มเหลว",
        unknown: "ไม่ทราบ",
      },
      errors: {
        unknownIntent: "คำขอไม่ถูกต้อง",
        missingGuideline: "ไม่ได้เลือกแนวทาง",
        serverConfiguration: "การตั้งค่าเซิร์ฟเวอร์ผิดพลาด โปรดลองใหม่อีกครั้ง",
        unexpected: "เกิดข้อผิดพลาด โปรดลองใหม่อีกครั้ง",
      },
      jobs: {
        title: "ประวัติการขอความเห็นที่สอง",
        description: "รายการประมวลผล 10 รายการล่าสุด",
        columns: {
          guideline: "แนวทาง",
          status: "สถานะ",
          attempts: "จำนวนครั้ง",
          queued: "เวลาเข้าคิว",
          completed: "เสร็จสิ้น",
          error: "ข้อผิดพลาด",
        },
      },
      progress: {
        title: "สถานะการวิเคราะห์ความเห็นที่สอง",
        stageLabel: "ขั้นตอนการทำงาน",
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "ปกติใช้เวลา 1–2 นาที",
        takingLonger: "ใช้เวลานานกว่าปกติเล็กน้อย โปรดรอสักครู่…",
        canLeave: "ระบบกำลังประมวลผล คุณสามารถออกจากหน้านี้ได้",
        retryAttemptTemplate: "พยายามครั้งที่ {current} จาก {max}",
        unknownGuideline: "การวิเคราะห์แนวทาง",
        stages: {
          queued: {
            title: "รอคิว",
            description: "การวิเคราะห์ความเห็นที่สองจะเริ่มในอีกสักครู่…",
          },
          loadingAnalysis: {
            title: "กำลังโหลดข้อมูล",
            description: "กำลังดึงข้อมูลการวิเคราะห์แนวทางและบริบทผู้ป่วย…",
          },
          generatingOpinion: {
            title: "กำลังสร้างความเห็น",
            description: "กำลังวิเคราะห์แผนการรักษาและประเมินทางคลินิกอย่างละเอียด…",
          },
          completed: {
            title: "เสร็จสมบูรณ์",
            description: "รายงานความเห็นที่สองของคุณพร้อมแล้ว",
          },
          failed: {
            title: "ล้มเหลว",
            description: "ไม่สามารถวิเคราะห์ได้สำเร็จ โปรดลองใหม่อีกครั้ง",
          },
        },
        errors: {
          generic:
            "การวิเคราะห์ล้มเหลว โปรดลองใหม่อีกครั้ง หรือติดต่อฝ่ายสนับสนุนหากปัญหาไม่ได้รับการแก้ไข",
        },
        progressAriaLabel: "ความคืบหน้าการวิเคราะห์ความเห็นที่สอง",
      },
      printHeader: {
        title: "รายงานความเห็นที่สอง Polaris",
        subtitle: "การทบทวนการวินิจฉัยและแผนการรักษาโดย AI อิสระ",
      },
    },
    deepSearch: {
      breadcrumb: "การค้นหาเชิงลึก",
      pageTitle: "การค้นหาเชิงลึก",
      pageDescription:
        "รันกระบวนการทำงานซ้ำระหว่าง AI และ Google Search เพื่อค้นหาทางเลือกการรักษาล่าสุด หลักฐานทางคลินิก และเอกสารอ้างอิงที่เกี่ยวข้องกับเคสของคุณ",
      apiErrors: {
        reportIdRequired: "ต้องระบุรหัสรายงาน",
        patientIdRequired: "ต้องระบุรหัสผู้ป่วย",
        reportNotFound: "ไม่พบรายงาน",
      },
      reportModal: {
        userQuestionLabel: "คำถามของผู้ใช้",
        reportTitle: "รายงานการค้นหาเชิงลึกของ Polaris",
        reportSubtitle: "การค้นหาวรรณกรรมเชิงลึกพร้อมการอ้างอิง",
        clinicalQuestionTitle: "คำถามทางคลินิก",
      },
      newSearch: {
        label: "ค้นหาเรื่องอะไร?",
        title: "เริ่มการค้นหาใหม่",
        description: "อธิบายคำถามทางคลินิกหรือประเด็นการตัดสินใจที่คุณต้องการค้นหาข้อมูล",
        placeholder:
          "ตัวอย่าง: ศึกษาการรักษาแบบมุ่งเป้าและกลยุทธ์การรักษาแบบผสมผสานสำหรับมะเร็งเต้านมระยะลุกลาม ER+/HER2- หลังจากการดื้อต่อ CDK4/6",
        button: "เริ่มการค้นหาเชิงลึก",
        buttonLoading: "กำลังเริ่มการค้นหาเชิงลึก…",
        helper:
          "เราจะรันเวิร์กโฟลว์ AI + Google Search แบบ 3 รอบ: เริ่มจากภาพกว้าง เจาะลึกประเด็นที่น่าสนใจ แล้วตรวจสอบความถูกต้องด้วยกรณีศึกษาและการทดลองทางคลินิก",
        suggestionsLabel: "ต้องการแรงบันดาลใจไหม?",
        suggestions: [
          "ตัวเลือกการรักษาล่าสุดสำหรับมะเร็งชนิดและระยะของฉันคืออะไร?",
          "เปรียบเทียบผลข้างเคียงและประสิทธิภาพของทางเลือกการรักษาปัจจุบันของฉัน",
          "ผลตรวจไบโอมาร์คเกอร์ของฉันมีความหมายต่อตัวเลือกการรักษาอย่างไร?",
          "สำรวจตัวเลือกการรักษาด้วยภูมิคุ้มกันบำบัดที่มีให้สำหรับอาการของฉัน",
        ],
        placeholderTitle: "เริ่มการค้นหาเชิงลึกครั้งแรกของคุณ",
        placeholderDescription:
          "บอกเราว่าคุณต้องการให้เราวิจัยเรื่องอะไร แล้วเราจะรันกระบวนการทำงาน AI + Google Search 3 รอบให้คุณ",
        badges: {
          geminiWithSearch: "AI + Google Search",
          rounds: "จำนวนรอบ: 3",
          references: "อ้างอิง: การอ้างอิงในเนื้อหา + แหล่งข้อมูลที่คัดสรร",
        },
        toastSuccess: "เพิ่มการค้นหาเชิงลึกลงในคิวแล้ว เราจะแจ้งให้ทราบเมื่อเสร็จสิ้น",
        toastError: "ไม่สามารถเริ่มการค้นหาเชิงลึกได้ โปรดลองอีกครั้ง",
        paymentRequiredToast: "เพิ่มเครดิตเพื่อเริ่มการค้นหาเชิงลึก",
      },
      previousSearches: {
        title: "ประวัติการค้นหา",
        description:
          "เลือกรายงานเพื่อดูผลลัพธ์ฉบับเต็ม รายละเอียดแต่ละรอบ และเอกสารอ้างอิง",
        empty: "ยังไม่มีการค้นหา เริ่มการค้นหาเชิงลึกครั้งแรกได้ที่ด้านบน",
        filterPlaceholder: "กรองตามการวินิจฉัย ไบโอมาร์คเกอร์ หรือการรักษา",
        clearFilter: "ล้าง",
        noMatches: "ไม่พบการค้นหาที่ตรงกับตัวกรองของคุณ",
        placeholderTitle: "เลือกรายงานเพื่อดูผลลัพธ์",
        placeholderDescription:
          "ใช้แผงควบคุมด้านซ้ายเพื่อเปิดรายงานอีกครั้งหรือสร้างคำถามใหม่",
        viewLatest: "ดูรายงานล่าสุด",
      },
      errors: {
        queryTooShort: "บอกเราว่าคุณต้องการให้วิจัยเรื่องอะไร (อย่างน้อย 8 ตัวอักษร)",
        insufficientData:
          "ต้องมีเอกสารหรือการรายงานด้วยตนเองอย่างน้อย 1 รายการเพื่อทำการค้นหาเชิงลึก",
        unknownAction: "การดำเนินการที่ไม่รู้จัก",
        roundSummaryFallback: "ไม่สามารถสร้างสรุปสำหรับรอบนี้ได้",
      },
      credits: {
        title: "ต้องใช้เครดิต",
        description:
          "คุณมีเครดิตไม่เพียงพอที่จะรันการค้นหาเชิงลึก การวิเคราะห์แต่ละครั้งต้องใช้ {credits} เครดิต",
        available: "มี {count} เครดิต",
        freeTrial: "เหลือสิทธิ์รันฟรี {runs} ครั้ง ({credits} เครดิตทดลองใช้ฟรี)",
        purchase: "ซื้อเครดิต",
      },
      reportViewer: {
        disclaimer:
          "การค้นหาเชิงลึกทำงานอัตโนมัติ 3 รอบ ผลลัพธ์ที่ได้ไม่ใช่คำแนะนำทางการแพทย์",
        tabs: {
          answer: "คำตอบ",
          sources: "แหล่งอ้างอิง",
          details: "รายละเอียด",
        },
        actions: {
          copy: "คัดลอก",
          print: "พิมพ์",
        },
        toasts: {
          copied: "คัดลอกรายงานไปยังคลิปบอร์ดแล้ว",
          copyFailed: "คัดลอกรายงานไม่สำเร็จ",
        },
        helpers: {
          queued: "การค้นหาเชิงลึกของคุณอยู่ในคิวและจะเริ่มในไม่ช้า…",
          processing: "กำลังค้นคว้าและวิเคราะห์แหล่งข้อมูล อาจใช้เวลาสักครู่…",
          failed: "เกิดข้อผิดพลาดระหว่างการค้นหา โปรดลองอีกครั้ง",
          groundingUnavailable:
            "ไม่สามารถตรวจสอบแหล่งข้อมูลการวิจัยได้หลังจากลองหลายครั้ง ไม่มีการใช้เครดิต โปรดเริ่มการค้นหาใหม่เพื่อลองอีกครั้ง",
          evidenceValidationFailed:
            "ไม่สามารถตรวจสอบหลักฐานการวิจัยได้อย่างปลอดภัยหลังจากลองหลายครั้ง ไม่มีการใช้เครดิต โปรดเริ่มการค้นหาใหม่เพื่อลองอีกครั้ง",
        },
        emptyTitle: "รายงานการค้นหาเชิงลึก",
        emptyDescription: "เลือกการค้นหาที่ผ่านมาเพื่อดูผลลัพธ์",
        emptyHelper: "เริ่มการค้นหาเชิงลึกใหม่เพื่อสร้างรายงานแบบเจาะจงพร้อมการอ้างอิง",
        headerTitle: "การค้นหาเชิงลึกด้วย AI",
        answer: {
          keySourcesTitle: "แหล่งอ้างอิงสำคัญ",
          keySourcesDescription: "แหล่งอ้างอิงบางส่วนที่สนับสนุนสรุปนี้",
          viewAllSources: "ดูแหล่งอ้างอิงทั้งหมด",
        },
        status: {
          completed: "เสร็จสมบูรณ์",
          failed: "ล้มเหลว",
          researching: "กำลังค้นหาข้อมูล",
          queued: "รอคิว",
          round1: "รอบที่ 1: สแกนภาพรวม (กว้าง)",
          round2: "รอบที่ 2: วิเคราะห์เจาะลึก",
          round3: "รอบที่ 3: ตรวจสอบความถูกต้อง",
          generating: "กำลังสร้างรายงานสรุป…",
        },
        progressLabel: "ความคืบหน้าของรอบ",
        patientContext: {
          title: "บริบทผู้ป่วย",
          description: "ข้อมูลสำคัญและประวัติจากตัวชี้วัดที่ส่งให้ระบบค้นหา",
          contextTitle: "ข้อมูลโดยย่อ",
          contextEmpty: "ไม่มีข้อมูลบริบท",
          biomarkerTitle: "สรุปตัวชี้วัด",
          biomarkerEmpty: "ไม่มีข้อมูลตัวชี้วัด",
        },
        rounds: {
          title: "รอบการค้นหา",
          description: "แต่ละรอบจะต่อยอดจากรอบก่อนหน้าเพื่อให้ได้ข้อมูลที่มีคุณภาพสูงที่สุด",
          awaitingFirst: "รอผลลัพธ์จากรอบแรก…",
          queuedTemplate: "รออีก {count} รอบ",
          badgeTemplate: "รอบที่ {n}",
          inProgress: "กำลังดำเนินการ",
          toggleDetails: "ดูรายละเอียดรอบ",
          queryPrefix: "คำค้นหา:",
          keyFindings: "ผลลัพธ์หลัก",
          recommendationsTitle: "ข้อเสนอแนะขั้นตอนถัดไป",
        },
        details: {
          technicalTitle: "รายละเอียดทางเทคนิค",
          technicalDescription: "ผลลัพธ์ดิบจากแต่ละรอบการค้นคว้า (อาจยาว)",
          showTechnicalDetails: "แสดงรายละเอียดทางเทคนิค",
          hideTechnicalDetails: "ซ่อนรายละเอียดทางเทคนิค",
        },
        mainReport: {
          title: "รายงานหลัก",
          description: "",
          pending: "รายงานฉบับสมบูรณ์จะแสดงเมื่อการค้นหาครบทุกรอบ",
        },
        references: {
          title: "เอกสารอ้างอิง",
          description: "รายการอ้างอิงที่เชื่อมโยงกับเนื้อหาในรายงาน",
        },
      },
      reportCard: {
        status: {
          queued: "รอคิว",
          processing: "กำลังประมวลผล",
          completed: "เสร็จสมบูรณ์",
          failed: "ล้มเหลว",
        },
        inProgress: "กำลังดำเนินการ",
        citationsLabel: "รายการอ้างอิง",
        readyLabel: "รายงานพร้อมแล้ว",
        roundProgressTemplate: "ความคืบหน้า {done} / {total}",
      },
      citations: {
        empty: "รายการอ้างอิงจะปรากฏเมื่อค้นหาเสร็จสิ้นอย่างน้อยหนึ่งรอบ",
        viewSource: "ดูต้นฉบับ",
        publishedPrefix: "เผยแพร่เมื่อ ",
        accessedPrefix: "เข้าถึงเมื่อ ",
      },
      mobileSummary: {
        text: "ค้นหางานวิจัยทางการแพทย์และรับสรุปที่อ้างอิงแหล่งข้อมูลตามเวชระเบียนของคุณ",
        nextStep: "เริ่มการค้นคว้าใหม่",
      },
    },
    marketplace: {
      breadcrumb: "การสนับสนุน R&D",
      pageTitle: "การสนับสนุน R&D",
      pageDescriptionTemplate:
        "{name} คุณสามารถเลือกเข้าร่วม R&D ที่ได้รับการอนุมัติได้ตามเงื่อนไขของคุณ ข้อมูลของคุณจะถูกใช้เพื่อสนับสนุนการวิจัยเพื่อพัฒนายาและการบำบัดให้ดีขึ้นเท่านั้น—ไม่ใช้เพื่อการตลาด เลือกแคมเปญ เพิกถอนเมื่อใดก็ได้ และติดตามค่าตอบแทนได้ในที่เดียว",
      nameFallback: "ผู้ป่วย",
      empty: {
        title: "ยังไม่พบแคมเปญแบ่งปันข้อมูล",
        description:
          "เมื่อ Polaris มีข้อมูลที่เพียงพอและพบแคมเปญวิจัยที่เหมาะกับคุณ รายการจะแสดงที่นี่",
        cta: "ตรวจสอบเอกสาร",
      },
      header: {
        matches: "พบ {count} รายการที่เหมาะสม",
      },
      safety: {
        title: "ความปลอดภัย 3 ขั้นตอน",
        bullets: {
          consent: "ศูนย์ควบคุมความยินยอม ดูแลการแชร์ทุกขั้นตอน",
          payout: "สถานะการจ่ายผลตอบแทนที่โปร่งใส",
          exports: "ประวัติการส่งออกและบันทึกการตรวจสอบครบถ้วน",
        },
      },
      protection: {
        title: "เราปกป้องข้อมูลของคุณอย่างไร",
        description:
          "ทุกแคมเปญจะแสดงชื่อองค์กร ผลตอบแทน ประเภทข้อมูลที่ขอ และระยะเวลาประมวลผล คุณสามารถเพิกถอนความยินยอมได้ทันที และเราจะอัปเดตการจ่ายเงินให้ทราบเมื่อมีการประมวลผล",
        badges: {
          consentLogged: "บันทึกความยินยอม",
          payoutTracked: "ติดตามการจ่ายเงิน",
          exportAudited: "ตรวจสอบการส่งออก",
        },
        assistant: {
          button: "ให้ผู้ช่วย Polaris ช่วยตรวจสอบข้อความยินยอม",
          toastTitle: "ต้องการความช่วยเหลือ?",
          toastDescription: "ผู้ช่วยสามารถร่างคำถามเพื่อส่งถึงผู้ประสานงานวิจัยได้",
        },
        rules: {
          title: "กฎของโปรแกรม",
          items: {
            rndOnly: "เฉพาะงานวิจัยและพัฒนาที่ได้รับอนุมัติเท่านั้น ไม่ใช้เพื่อการตลาด",
            internalTraining:
              "ไม่มีการฝึก AI ของบุคคลที่สาม อนุญาตเฉพาะการฝึกโมเดลภายในของ Polaris",
            compensation:
              "ค่าตอบแทนได้รับการสนับสนุนจากผู้สนับสนุนต่อการส่งออก พร้อมหมายเลขอ้างอิง",
            revocation: "เพิกถอนได้ทุกเมื่อ การเพิกถอนจะยกเลิกการส่งออกที่อยู่ในคิวทันที",
          },
        },
      },
      cohortMatches: {
        title: "กลุ่มการวิจัยที่อาจเหมาะสม",
        description:
          "ระบบ Polaris จะอัปเดตการจับคู่ทุกคืน ใช้รายการนี้เพื่อแนะนำการสนทนากับทีมผู้ดูแลก่อนเริ่มการส่งออกข้อมูล",
        empty:
          "ยังไม่มีกลุ่มการวิจัยที่ตรงเงื่อนไข อัปโหลดข้อมูลเพิ่มเติมหรือกลับมาตรวจสอบใหม่ภายหลัง",
        table: {
          campaign: "แคมเปญ",
          reason: "เหตุผลที่ตรงเงื่อนไข",
          matchedAt: "เวลาที่จับคู่",
        },
        unknownCampaign: "แคมเปญที่ไม่ระบุ",
        reasonFallback: "ตรงตามเกณฑ์ของกลุ่มการวิจัย",
      },
      campaigns: {
        title: "แคมเปญ",
        description: "เลือกดูโครงการที่คุณมีสิทธิ์เข้าร่วม และเปิด/ปิดความยินยอมได้ตามต้องการ",
        organizationFallback: "การศึกษาอิสระ",
        badge: {
          consented: "ยินยอมแล้ว",
          review: "รอตรวจสอบ",
        },
        rewardLabel: "รับ {amount}",
        descriptionFallback: "ไม่มีคำอธิบาย",
      },
      consent: {
        title: "ศูนย์ควบคุมความยินยอม",
        description:
          "ให้สิทธิ์ ตรวจสอบ หรือเพิกถอนการเข้าถึงสำหรับแคมเปญที่เลือก การเปลี่ยนแปลงจะมีผลทันที",
        receipt: {
          title: "ใบรับรองความยินยอม",
          description:
            "เพื่อความสามารถในการตรวจสอบ Polaris จะเก็บแฮชใบรับรองแบบเข้ารหัสสำหรับการอัปเดตความยินยอมแต่ละครั้ง (เก็บไว้ถาวร)",
          hashLabel: "แฮชใบรับรอง",
          jsonTitle: "JSON ของใบรับรอง",
          integrity: {
            verified: "ยืนยันแล้ว",
            unverified: "ยังไม่ยืนยัน",
          },
          readOnlyDescriptionTemplate: "ใบรับรองแบบอ่านอย่างเดียวสำหรับ {name}",
          copy: "คัดลอกแฮช",
          copied: "คัดลอกแล้ว",
          copyError: "เราไม่สามารถคัดลอกแฮชนั้นได้ โปรดลองอีกครั้ง",
          unavailable: "ยังไม่พร้อมใช้งาน",
        },
        status: {
          pending: "รอการตรวจสอบ",
          active: "ให้ความยินยอมแล้ว",
          revoked: "เพิกถอนแล้ว",
        },
        rewardLedger: {
          title: "ประวัติการจ่ายผลตอบแทน",
          empty: "ยังไม่มีการจ่ายผลตอบแทน รายการจะปรากฏเมื่อมีการประมวลผลรอบการจ่ายเงิน",
          table: {
            amount: "จำนวนเงิน",
            type: "ประเภท",
            status: "สถานะ",
            notes: "หมายเหตุ",
          },
        },
        exports: {
          title: "ประวัติการส่งออกข้อมูล",
          empty:
            "ยังไม่มีการส่งออกข้อมูล เมื่อมีการแบ่งปันข้อมูล รายการจะแสดงที่นี่พร้อมข้อมูลอ้างอิงการชำระเงิน",
          table: {
            exported: "วันที่ส่งออก",
            dataTypes: "ประเภทข้อมูล",
            records: "จำนวนรายการ",
            paymentStatus: "สถานะการชำระเงิน",
            reference: "หมายเลขอ้างอิง",
            download: "ดาวน์โหลด",
          },
          caption: "ประวัติการส่งออกสำหรับแคมเปญที่เลือก",
          actions: {
            generate: "สร้างการส่งออก",
            generating: "กำลังสร้าง…",
            download: "ดาวน์โหลด",
            downloadAria: "ดาวน์โหลดการส่งออก {format}",
            expired: "ลิงก์หมดอายุ",
            unavailable: "ยังไม่พร้อมใช้งาน",
            expiresLabel: "ลิงก์หมดอายุ {date}",
          },
        },
        batches: {
          title: "รอบการจ่ายเงิน",
          empty: "ยังไม่มีชุดการชำระเงินที่บันทึกไว้",
          caption: "รายการส่งจ่ายเงินล่าสุดสำหรับมาร์เก็ตเพลส",
          table: {
            batch: "รอบที่",
            processor: "ผู้ดำเนินการ",
            items: "รายการ",
            submitted: "ส่งเมื่อ",
            status: "สถานะ",
          },
          description:
            "การชำระเงินดำเนินการผ่านคิวการชำระเงินของ Polaris คุณสามารถตรวจสอบชุดล่าสุดด้านล่าง",
        },
        revocationDialog: {
          title: "เพิกถอนความยินยอม",
          description:
            "แจ้งเหตุผลที่คุณเพิกถอนความยินยอม เราจะบันทึกไว้พร้อมกับประวัติการจ่ายเงินและการส่งออกเพื่อการปฏิบัติตามข้อกำหนด",
          reasonLabel: "เหตุผล (ไม่บังคับ)",
          reasonPlaceholder: "แจ้งเหตุผลในการเพิกถอนความยินยอม…",
          recentReferences: "หมายเลขอ้างอิงการจ่ายเงินล่าสุด",
          noReferences:
            "ยังไม่มีหมายเลขอ้างอิงการจ่ายเงิน คุณยังสามารถเพิกถอนได้ทันที การเปลี่ยนแปลงจะมีผลทันที",
          cancel: "ยกเลิก",
          submit: "เพิกถอนความยินยอม",
          submitting: "กำลังเพิกถอน…",
        },
        payoutReferences: {
          title: "หมายเลขอ้างอิงการจ่ายเงินล่าสุด",
          description:
            "ใบเสร็จการส่งออกพร้อมหมายเลขอ้างอิงจะแสดงที่นี่หลังจากชุดการชำระเงินตรวจสอบเสร็จสิ้น",
          copied: "คัดลอกหมายเลขอ้างอิงไปยังคลิปบอร์ดแล้ว",
          copiedBadge: "คัดลอกแล้ว",
          copyLabel: "คัดลอกหมายเลขอ้างอิงการจ่ายเงิน {reference}",
          copyError: "ไม่สามารถคัดลอกหมายเลขอ้างอิงได้ กรุณาลองอีกครั้ง",
        },
        emptyState: "เลือกแคมเปญเพื่อจัดการความยินยอมและตรวจสอบการจ่ายเงิน",
        toggleHelper:
          "คุณสามารถเพิกถอนความยินยอมได้ทันที การเพิกถอนจะหยุดการส่งออกในอนาคตและยกเลิกงานส่งออกที่อยู่ในคิว",
        toggleLabel: "อนุญาตให้ Polaris แชร์ข้อมูลที่ไม่ระบุตัวตนสำหรับแคมเปญนี้",
      },
      toasts: {
        consent: {
          grantedTitle: "ให้ความยินยอมแล้ว",
          grantedDescription:
            "Polaris จะรวมข้อมูลที่ไม่ระบุตัวตนของคุณในการส่งออกครั้งถัดไป",
          revokedTitle: "ยกเลิกความยินยอมแล้ว",
          revokedDescription: "การส่งออกในอนาคตจะหยุดทันที",
          updateFailedTitle: "ไม่สามารถอัปเดตความยินยอมได้",
        },
        exports: {
          queuedTitle: "จัดคิวการส่งออกแล้ว",
          queuedDescriptionTemplate: "จัดคิว {count} รายการสำหรับการส่งออก",
          queuedDescriptionFallback: "จัดคิวงานส่งออกแล้ว โปรดติดตามด้านล่างจนเสร็จสิ้น",
          failedTitle: "ส่งออกข้อมูลไม่สำเร็จ",
          queueNotConfigured: "คิวการส่งออกไม่ได้ถูกกำหนดค่า",
          sectionRequired: "เลือกอย่างน้อยหนึ่งส่วนสำหรับการส่งออก",
          startFailed: "เราไม่สามารถเริ่มการส่งออกนั้นได้ โปรดลองอีกครั้งในอีกสักครู่",
        },
      },
      apiErrors: {
        campaignNotFound: "ไม่พบแคมเปญ",
        campaignNotAcceptingResponses: "แคมเปญนี้ยังไม่รับการตอบกลับในขณะนี้",
        consentChangeNotConfirmed: "ไม่สามารถยืนยันการเปลี่ยนแปลงความยินยอมได้",
      },
      tips: {
        title: "เกร็ดความรู้มาร์เก็ตเพลส",
        description: "เคล็ดลับเพื่อการควบคุมข้อมูลของคุณ",
        entries: {
          reviewConsent: {
            title: "ตรวจสอบ PDF ความยินยอม",
            description:
              "ทุกแคมเปญจะลิงก์ไปยังเอกสารความยินยอมที่มีผลทางกฎหมาย Polaris จัดเก็บทุกเวอร์ชันไว้เพื่อการตรวจสอบ",
          },
          trackPayouts: {
            title: "ติดตามผลตอบแทน",
            description:
              "สถานะ 'รอดำเนินการ' จะเปลี่ยนเป็น 'ส่งแล้ว' เมื่อระบบประมวลผลรอบการจ่ายเงิน เราจะแจ้งเตือนคุณผ่านหน้าแรกของผู้ช่วย",
          },
          controlExports: {
            title: "ควบคุมการส่งออก",
            description:
              "คุณสามารถดาวน์โหลดประวัติการส่งออก หรือเพิกถอนการแชร์ได้ตลอดเวลา Polaris จะอัปเดตข้อมูลกับพาร์ทเนอร์ให้อัตโนมัติ",
          },
        },
      },
      summaryCards: {
        earnings: {
          title: "รายได้ตลอดอายุการใช้งาน",
          helper: "ค่าตอบแทนรวมจากการจ่ายเงินที่ตรวจสอบแล้วจากพันธมิตรในทุกแคมเปญ",
        },
        consents: {
          title: "ความยินยอมที่ใช้งาน",
          valueTemplate: "{active} / {total}",
          helper: "ติดตามจำนวนแคมเปญที่สามารถรับข้อมูลที่ไม่ระบุตัวตนของคุณ",
          activeLabel: "ใช้งาน",
        },
        privacy: {
          title: "การรับประกันความเป็นส่วนตัว",
          helper:
            "คุณควบคุมได้ด้วยความยินยอมแยกตามแคมเปญ การเพิกถอน และประวัติการส่งออก การเผยแพร่จะปิดไว้จนกว่าการตรวจสอบความเป็นส่วนตัวจะได้รับอนุมัติ",
          bullets: {
            encrypt: "การส่งออกถูกเข้ารหัสพร้อมลิงก์ดาวน์โหลดที่มีวันหมดอายุ",
            audit: "ความยินยอม การจ่ายเงิน และประวัติการส่งออกถูกบันทึกตามแคมเปญ",
            revoke: "การเพิกถอนความยินยอมจะหยุดการแชร์ข้อมูลในอนาคตทันที",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "ติดตามตัวชี้วัดทางชีวภาพ",
      breadcrumb: "ตัวชี้วัดทางชีวภาพ",
      pageTitle: "ติดตามตัวชี้วัดทางชีวภาพ",
      pageDescription:
        "ติดตามผลตรวจทางห้องปฏิบัติการของคุณตามช่วงเวลา เปรียบเทียบกับค่ามาตรฐาน และรับการแจ้งเตือนจาก AI เมื่อมีการเปลี่ยนแปลงที่สำคัญ",
      header: {
        showingTemplate:
          "แสดง {biomarkers} ตัวชี้วัด · รวม {readings} รายการ · {flagged} รายการอยู่นอกช่วงปกติ",
        toggleAll: "แสดงทั้งหมด",
        toggleFlaggedOnly: "แสดงเฉพาะค่านอกช่วง",
      },
      empty: "ยังไม่มีผลลัพธ์สำหรับตัวกรองนี้ เพิ่มผลตรวจแรกของคุณเพื่อเริ่มติดตามแนวโน้ม",
      table: {
        biomarker: "ตัวชี้วัด",
        trend: "แนวโน้ม",
        latestValue: "ค่าล่าสุด",
        referenceRange: "ช่วงอ้างอิง",
        date: "วันที่",
        status: "สถานะ",
      },
      card: {
        readingsCount: "{count} รายการ",
        trendAria: "กราฟแนวโน้ม {biomarker}",
        viewDescriptionAria: "ดูคำอธิบายสำหรับ {biomarker}",
        latestValue: "ค่าล่าสุด",
        referenceRange: "ช่วงอ้างอิง",
        date: "วันที่",
        status: "สถานะ",
      },
      dateUnknown: "ไม่ทราบวันที่",
      uploadedDateDetailTemplate: "อัปโหลด {date}",
      assistantSummary: {
        emptyNoNumeric:
          "ยังไม่มีแนวโน้มตัวชี้วัดแบบตัวเลขให้แสดง เพิ่มผลตรวจที่เป็นตัวเลขเพื่อดูแนวโน้ม",
        emptyNoReadings:
          "ยังไม่มีผลตรวจตัวชี้วัด เพิ่มผลตรวจแรกของคุณเพื่อให้ผู้ช่วยช่วยสรุปแนวโน้มและแจ้งเตือน",
        dateLabelTemplate: " เมื่อ {date}",
        flaggedOneTemplate:
          "Polaris ตรวจพบตัวชี้วัดที่อยู่นอกช่วง 1 รายการ {biomarker} มีค่า {value}{unit}{dateLabel}",
        flaggedManyTemplate:
          "Polaris ตรวจพบตัวชี้วัดที่อยู่นอกช่วง {count} รายการ {biomarker} มีค่า {value}{unit}{dateLabel}",
        inRangeOneTemplate:
          "ตัวชี้วัดนี้อยู่ในช่วงปกติ ค่าล่าสุด {biomarker} {value}{unit}{dateLabel}",
        inRangeManyTemplate:
          "ตัวชี้วัดแบบตัวเลข {count} รายการอยู่ในช่วงปกติ ค่าล่าสุด {biomarker} {value}{unit}{dateLabel}",
      },
      statusLegend: "สถานะเปรียบเทียบค่าล่าสุดกับช่วงอ้างอิง สีแดงหมายถึงอยู่นอกช่วง",
      status: {
        noRange: "ยังไม่กำหนดช่วง",
        noRangeHelper: "ยังไม่มีการระบุช่วงอ้างอิง",
        above: "สูงกว่าช่วง",
        aboveHelper: "เป้าหมาย ≤ {max}",
        below: "ต่ำกว่าช่วง",
        belowHelper: "เป้าหมาย ≥ {min}",
        within: "อยู่ในช่วง",
        withinHelper: "อยู่ในช่วงเป้าหมาย",
        qualitative: "เชิงคุณภาพ",
        qualitativeHelper: "ผลลัพธ์ที่ไม่ใช่ตัวเลข",
      },
      dialog: {
        trigger: "เพิ่มค่าการตรวจ",
        title: "เพิ่มค่าตัวชี้วัดทางชีวภาพ",
        description:
          "บันทึกผลตรวจใหม่เพื่อให้เห็นแนวโน้มล่าสุด และทราบทันทีว่าค่าอยู่ในเกณฑ์ปกติหรือไม่",
        form: {
          biomarkerLabel: "ตัวชี้วัด",
          biomarkerPlaceholder: "เช่น CA‑125",
          valueLabel: "ค่า",
          unitLabel: "หน่วย",
          unitPlaceholder: "mg/dL",
          refMinLabel: "ช่วงอ้างอิง (ต่ำสุด)",
          refMaxLabel: "ช่วงอ้างอิง (สูงสุด)",
          optionalPlaceholder: "ระบุหรือไม่ก็ได้",
          observedLabel: "บันทึกเมื่อ",
          saveButton: "บันทึกค่าการตรวจ",
          saving: "กำลังบันทึก…",
          cancel: "ยกเลิก",
        },
      },
      toasts: {
        saved: "บันทึกค่าตัวชี้วัดทางชีวภาพแล้ว",
        saveError: "ไม่สามารถบันทึกค่าตัวชี้วัดทางชีวภาพได้ โปรดลองอีกครั้ง",
        invalid: "กรุณาตรวจสอบช่องที่ระบุ แล้วลองอีกครั้ง",
      },
      categories: {
        trendable: {
          title: "ค่าตัวเลขและตัวชี้วัด",
          description: "ค่าตัวเลขที่สามารถติดตามแนวโน้มได้เทียบกับช่วงอ้างอิงตามเวลา",
        },
        molecular: {
          title: "ผลตรวจระดับโมเลกุลและจีโนม",
          description: "ผลเชิงคุณภาพ เช่น การกลายพันธุ์ การหลอมรวม หรือมาร์กเกอร์ IHC",
        },
        other: {
          title: "ตัวชี้วัดทางชีวภาพอื่น ๆ",
          description: "ค่าที่ไม่เข้ากับหมวดหมู่ด้านบน",
        },
      },
      historyDialog: {
        titleTemplate: "ประวัติของ {biomarker}",
        descriptionTemplate: "กำลังแสดง {count} ค่า ตามลำดับเวลา",
        empty: "ยังไม่มีข้อมูล",
        close: "ปิด",
      },
      mobileSummary: {
        text: "ติดตามผลตรวจทางห้องปฏิบัติการของคุณตามเวลาพร้อมการวิเคราะห์แนวโน้มและการเปรียบเทียบค่าอ้างอิง",
        nextStep: "เพิ่มค่าใหม่",
      },
    },
    settings: {
      menu: {
        title: "การตั้งค่า",
        account: "บัญชี",
        credits: "เครดิต",
        appearance: "การแสดงผล",
        language: "ภาษา",
        connections: "การเชื่อมต่อ",
        notifications: "การแจ้งเตือน",
        sessions: "เซสชัน",
        password: "รหัสผ่าน",
        email: "อีเมล",
      },
      pages: {
        account: {
          title: "บัญชี",
          avatar: "อวาตาร์",
          clickToChange: "คลิกที่อวาตาร์เพื่อเปลี่ยนรูปโปรไฟล์",
          nameEmail: "ชื่อและอีเมล",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "การเข้าสู่ระบบปัจจุบัน",
          signedInAs: "คุณเข้าสู่ระบบในชื่อ {email}",
          deleteAccount: "ลบบัญชี",
          deleteDescription: "เมื่อลบแล้ว บัญชีของคุณจะถูกลบอย่างถาวรและไม่สามารถกู้คืนได้",
          deleteDialog: {
            title: "ยืนยันครั้งสุดท้าย",
            descriptionTemplate:
              "การดำเนินการนี้ย้อนกลับไม่ได้ เพื่อยืนยัน โปรดกรอกอีเมล {email}.",
            placeholderTemplate: "พิมพ์ {email} เพื่อยืนยัน",
          },
          errors: {
            invalidFormData: "ข้อมูลฟอร์มไม่ถูกต้อง",
            adminAccountCannotDelete: "ไม่สามารถลบบัญชีผู้ดูแลระบบได้",
            accountDeleted: "ลบบัญชีแล้ว",
            noAvatarToDelete: "ไม่มีรูปโปรไฟล์ที่จะลบ",
            avatarDeleted: "ลบรูปโปรไฟล์แล้ว",
            avatarUpdated: "อัปเดตรูปโปรไฟล์แล้ว",
            invalidIntent: "คำสั่งไม่ถูกต้อง",
            unexpectedError: "เกิดข้อผิดพลาดที่ไม่คาดคิด",
          },
        },
        credits: {
          title: "เครดิต",
          description: "ดูยอดคงเหลือ เติมเครดิต และตรวจสอบการใช้งานล่าสุด",
          addCredits: {
            title: "เติมเครดิต",
            description: "ชำระเงินอย่างปลอดภัยผ่าน {provider}",
            helper: "เครดิตไม่มีวันหมดอายุและใช้สำหรับการวิเคราะห์ด้วย AI",
            cta: "เติมเครดิตผ่าน Stripe",
          },
          history: {
            title: "ธุรกรรมล่าสุด",
            description: "ประวัติการอัปเดตเครดิต 10 รายการล่าสุด",
            empty: "ยังไม่มีธุรกรรม",
            headers: {
              date: "วันที่",
              type: "ประเภท",
              description: "รายละเอียด",
              amount: "จำนวน",
            },
          },
        },
        appearance: {
          title: "การแสดงผล",
          description:
            "ปรับแต่งรูปแบบการแสดงผลของแอป สามารถสลับโหมดกลางวัน/กลางคืนโดยอัตโนมัติได้",
          largeText: {
            title: "ตัวอักษรใหญ่",
            description: "เพิ่มขนาดตัวอักษรและระยะห่างทั่วทั้งแอป",
          },
        },
        language: {
          title: "ภาษา",
          description: "ตั้งค่าภาษาสำหรับเนื้อหาที่ AI สร้างและบทสรุปต่างๆ",
          hint: "การตั้งค่านี้จะกำหนดภาษาที่ใช้แสดงผลเนื้อหาจาก AI",
          save: "บันทึกการตั้งค่า",
          saving: "กำลังบันทึก…",
          toasts: {
            invalidSelection: "การเลือกภาษาไม่ถูกต้อง",
            updated: "อัปเดตการตั้งค่าภาษาแล้ว",
          },
        },
        connections: {
          title: "การเชื่อมต่อ",
          description: "เชื่อมต่อบัญชีของคุณกับบริการของบุคคลที่สามจากรายการด้านล่าง",
          status: {
            connectedOnTemplate: "เชื่อมต่อเมื่อ {date}",
            notConnected: "ยังไม่ได้เชื่อมต่อ",
          },
          actions: {
            connect: "เชื่อมต่อ",
            disconnect: "ยกเลิกการเชื่อมต่อ",
            connecting: "กำลังเชื่อมต่อ…",
            disconnecting: "กำลังยกเลิกการเชื่อมต่อ…",
          },
          toasts: {
            connectFailed: "เชื่อมต่อไม่สำเร็จ",
            disconnectFailed: "ยกเลิกการเชื่อมต่อไม่สำเร็จ",
          },
        },
        notifications: {
          title: "การแจ้งเตือน",
          description:
            "กำหนดช่องทางและเวลาที่ต้องการให้ Polaris แจ้งเตือนเกี่ยวกับสุขภาพของคุณ",
          toasts: {
            unsupportedAction: "การดำเนินการที่ไม่รองรับ",
            channelsRequired: "เลือกช่องทางการส่งอย่างน้อยหนึ่งช่องทาง",
            updateFailed: "ไม่สามารถอัปเดตการตั้งค่าการเตือนได้",
            updated: "อัปเดตการตั้งค่าการเตือนแล้ว",
          },
          form: {
            cardTitle: "ตั้งค่าการแจ้งเตือน",
            cardDescription: "ระบุความถี่และช่องทางรับข่าวสาร",
            enableLabel: "เปิดการแจ้งเตือน",
            enableDescription:
              "รับสรุปเอกสารรายวัน สรุปจาก AI และข้อมูลการทดลองทางคลินิกที่น่าสนใจ",
            cadenceLabel: "ความถี่",
            sendTimeLabel: "เวลาแจ้งเตือน (UTC)",
            timezoneLabel: "โซนเวลา",
            timezoneFootnote: "ใช้โซนเวลานี้สำหรับการแจ้งเตือนทั้งหมด",
            channelsLabel: "ช่องทางการส่ง",
            cadenceOptions: {
              daily: "รายวัน",
              weekly: "รายสัปดาห์",
              monthly: "รายเดือน",
            },
            channelNames: {
              email: "อีเมล",
              sms: "SMS",
              push: "การแจ้งเตือนแบบพุช",
            },
            save: "บันทึกการตั้งค่า",
            saving: "กำลังบันทึก…",
          },
          upcoming: {
            title: "ตารางการแจ้งเตือนถัดไป",
            description: "ติดตามการแจ้งเตือนที่จะถึงและประวัติการส่งล่าสุด",
            nextReminder: "การเตือนครั้งถัดไป",
            disabled: "ขณะนี้ปิดการใช้งานการแจ้งเตือนอยู่",
            recentTitle: "การแจ้งเตือนล่าสุด",
            recentEmpty: "ยังไม่มีประวัติการแจ้งเตือน",
            table: {
              headers: {
                scheduled: "กำหนดเวลา",
                channel: "ช่องทาง",
                status: "สถานะ",
                sent: "ส่งแล้ว",
              },
              statuses: {
                sent: "ส่งแล้ว",
                failed: "ล้มเหลว",
                pending: "รอดำเนินการ",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "ข้อผิดพลาด",
              errorDescription: "ไม่สามารถโหลดสถิติการแจ้งเตือนได้",
              cards: {
                totalTitle: "ส่งทั้งหมด",
                totalSubtitle: "การแจ้งเตือนทางอีเมลทั้งหมด",
                deliveredTitle: "ส่งถึงแล้ว",
                deliveredSubtitle: "อัตราสำเร็จ {rate}%",
                failedTitle: "ล้มเหลว",
                failedSubtitle: "อัตราล้มเหลว {rate}%",
                pendingTitle: "รอดำเนินการ",
                pendingSubtitle: "รอการส่ง",
              },
              activity: {
                title: "กิจกรรมล่าสุด",
                description: "กิจกรรมการแจ้งเตือนทางอีเมลใน 7 วันที่ผ่านมา",
                legendDaily: "กิจกรรมรายวัน",
                legendSent: "ส่งแล้ว",
                legendFailed: "ล้มเหลว",
                emptyTitle: "ไม่มีกิจกรรมล่าสุด",
                emptySubtitle: "กิจกรรมการแจ้งเตือนของคุณจะแสดงที่นี่",
              },
              quick: {
                title: "ตัวชี้วัดประสิทธิภาพ",
                description: "ตัวชี้วัดประสิทธิภาพการส่งอีเมล",
                successRate: "อัตราการส่งสำเร็จ",
                avgDaily: "อีเมลเฉลี่ยต่อวัน",
                perDaySuffix: "/วัน",
                systemHealth: "สถานะระบบ",
                healthGood: "ปกติ",
                healthNeedsAttention: "ต้องตรวจสอบ",
              },
            },
            history: {
              errorTitle: "ข้อผิดพลาด",
              errorDescription: "ไม่สามารถโหลดประวัติการแจ้งเตือนได้",
              headerTitle: "ประวัติอีเมล",
              headerDescription: "ดูประวัติการแจ้งเตือนทางอีเมลและสถานะการส่ง",
              totalTemplate: "การแจ้งเตือนทั้งหมด {count} รายการ",
              searchPlaceholder: "ค้นหาการแจ้งเตือน…",
              statusPlaceholder: "กรองตามสถานะ",
              filterAll: "ทุกสถานะ",
              filterSent: "ส่งแล้ว",
              filterFailed: "ล้มเหลว",
              filterPending: "รอดำเนินการ",
              filterCancelled: "ยกเลิกแล้ว",
              emptyTitle: "ไม่พบการแจ้งเตือน",
              emptyAdjustFilters: "ลองปรับตัวกรองของคุณ",
              emptyWillAppear: "การแจ้งเตือนทางอีเมลจะแสดงที่นี่เมื่อถูกส่ง",
              loadMore: "โหลดเพิ่มเติม (เร็วๆ นี้)",
              item: {
                toPrefix: "ถึง: ",
                sentTemplate: "ส่งเมื่อ {date}",
                createdTemplate: "สร้างเมื่อ {date}",
                showMore: "แสดงเพิ่มเติม",
                showLess: "แสดงน้อยลง",
                idLabel: "รหัสการแจ้งเตือน:",
                errorLabel: "ข้อผิดพลาด:",
                templateLabel: "เทมเพลต:",
              },
            },
          },
        },
        email: {
          title: "อีเมลแจ้งเตือน",
          description: "จัดการการตั้งค่าการแจ้งเตือนและข่าวสารผ่านทางอีเมล",
          cardTitle: "ตั้งค่าอีเมล",
          cardDescription: "กำหนดว่าเมื่อใดและอย่างไรที่คุณต้องการรับการแจ้งเตือนทางอีเมล",
          save: "บันทึกการตั้งค่า",
          saving: "กำลังบันทึก…",
          unsavedChanges: "คุณมีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก",
          toasts: {
            saveSuccess: "อัปเดตการตั้งค่าการแจ้งเตือนเรียบร้อยแล้ว",
            saveError: "ไม่สามารถอัปเดตการตั้งค่าได้",
          },
          enableLabel: "เปิดการแจ้งเตือนทางอีเมล",
          enableDescription: "รับการแจ้งเตือนจาก Polaris ผ่านทางอีเมล",
          enableDescriptionTemplate: "รับการแจ้งเตือนทางอีเมลที่ {email}",
          frequencyLabel: "ความถี่ของการแจ้งเตือน",
          frequencyHelp: "เลือกความถี่ที่คุณต้องการรับข้อมูล",
          digestTimeLabel: "เวลาส่งสรุป",
          digestTimeHelp: "คุณอยากรับสรุปรายวันเวลาใด?",
          categoriesLabel: "หมวดหมู่การแจ้งเตือน",
          categoriesDescription: "เลือกประเภทของการแจ้งเตือนที่คุณต้องการรับ",
          testEmail: {
            button: "ทดสอบอีเมล",
            sendingLabel: "กำลังส่ง…",
            firstNameFallback: "ผู้ใช้ทดสอบ",
            successToast: "ส่งอีเมลทดสอบเรียบร้อยแล้ว",
            errorToast: "ส่งอีเมลทดสอบไม่สำเร็จ",
          },
          frequencyOptions: {
            instant: "ทันที",
            daily: "รายวัน",
            weekly: "รายสัปดาห์",
            never: "ไม่ต้องแจ้งเตือน",
          },
          categories: {
            appointments: {
              name: "นัดหมาย",
              description: "แจ้งเตือนเมื่อใกล้ถึงวันนัดหมาย",
            },
            documents: {
              name: "เอกสาร",
              description: "แจ้งเตือนเมื่อมีการอัปโหลดเอกสารใหม่",
            },
            messages: {
              name: "ข้อความ",
              description: "แจ้งเตือนเมื่อมีข้อความใหม่จากทีมดูแล",
            },
            biomarkers: {
              name: "ตัวชี้วัดทางชีวภาพ",
              description: "การแจ้งเตือนเกี่ยวกับผลตรวจและค่าที่ผิดปกติ",
            },
            tasks: {
              name: "งานและการเตือน",
              description: "เตือนงานที่ต้องทำและกำหนดส่ง",
            },
            system: {
              name: "การแจ้งเตือนระบบ",
              description: "อัปเดตระบบและการแจ้งเตือนสำคัญเกี่ยวกับบัญชี",
            },
            marketing: {
              name: "ข่าวสารและอัปเดต",
              description: "ข่าวอัปเดตฟีเจอร์ใหม่ เคล็ดลับ และจดหมายข่าว",
            },
          },
        },
        password: {
          title: "รหัสผ่าน",
          changeTitle: "เปลี่ยนรหัสผ่าน",
          changeDescription:
            "หากคุณตั้งรหัสผ่านไว้แล้ว สามารถเปลี่ยนรหัสผ่านใหม่ได้ที่นี่ หรือรีเซ็ตใหม่ได้หากลืมรหัสผ่าน",
          resetTitle: "รีเซ็ตรหัสผ่าน",
          resetDescription:
            "หากลืมรหัสผ่าน คุณสามารถรีเซ็ตได้ที่นี่ หรือหากสมัครผ่าน Github / Google ก็สามารถตั้งรหัสผ่านใหม่ได้เช่นกัน",
          resetCta: "รีเซ็ตรหัสผ่าน ↗",
          dialog: {
            trigger: "เปลี่ยนรหัสผ่าน",
            title: "เปลี่ยนรหัสผ่าน",
            description:
              "เปลี่ยนรหัสผ่านของคุณที่นี่ คุณสามารถเปลี่ยนรหัสผ่านและตั้งรหัสผ่านใหม่ได้",
            fields: {
              currentPassword: "รหัสผ่านปัจจุบัน",
              newPassword: "รหัสผ่านใหม่",
              confirmNewPassword: "ยืนยันรหัสผ่านใหม่",
            },
            actions: {
              save: "บันทึกการเปลี่ยนแปลง",
              saving: "กำลังบันทึก…",
            },
            toasts: {
              success: "เปลี่ยนรหัสผ่านสำเร็จ! เซสชันอื่นถูกเพิกถอนแล้ว",
              error: "เกิดข้อผิดพลาดที่ไม่คาดคิด",
            },
          },
        },
        sessions: {
          title: "เซสชัน",
          description:
            "คุณสามารถออกจากระบบจากอุปกรณ์อื่น ๆ ได้ทั้งหมดที่นี่ ด้านล่างแสดงรายการเข้าใช้งานล่าสุด หากสงสัยว่ามีคนอื่นเข้าใช้งาน แนะนำให้เปลี่ยนรหัสผ่านทันที",
          errorLoading: "เกิดข้อผิดพลาดระหว่างโหลดเซสชัน",
          refresh: "รีเฟรช",
          empty: "ไม่พบเซสชัน",
          toastSuccess: "ออกจากระบบจากเซสชันอื่นเรียบร้อยแล้ว",
          toastError: "เกิดข้อผิดพลาดที่ไม่คาดคิด",
          revoke: {
            trigger: "ออกจากระบบจากเซสชันอื่น",
            title: "แน่ใจหรือไม่?",
            description:
              "คุณต้องการออกจากระบบจากเซสชันอื่นทั้งหมดหรือไม่? การทำเช่นนี้จะออกจากระบบทุกเซสชันยกเว้นเซสชันปัจจุบัน",
            cancel: "ยกเลิก",
            confirm: "ออกจากระบบ",
            confirming: "กำลังออกจากระบบ…",
          },
          labels: {
            currentDevice: "อุปกรณ์ปัจจุบัน",
            ipAddress: "ที่อยู่ IP: {address}",
            unknownIp: "ไม่ระบุ IP",
            unknownSystem: "ไม่ระบุระบบปฏิบัติการ",
            unknownBrowser: "ไม่ระบุเบราว์เซอร์",
            lastActive: "ใช้งานล่าสุด: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "เพิ่มงาน",
        addTaskDisabled: "เฉพาะผู้จัดการเท่านั้นที่สามารถเพิ่มงานใหม่ได้",
        adding: "กำลังเพิ่ม…",
        add: "เพิ่มงาน",
        addPlaceholder: "เพิ่มไปที่ {column}",
        viewDetails: "ดูรายละเอียด",
        moveUp: "เลื่อนขึ้น",
        moveDown: "เลื่อนลง",
        toPreviousColumn: "ไปคอลัมน์ก่อนหน้า",
        toNextColumn: "ไปยังคอลัมน์ถัดไป",
        dragHandleDescription: "ปุ่มสำหรับลาก",
        caregiver: "สมาชิกทีมผู้ดูแล",
        unassigned: "ยังไม่ได้มอบหมาย",
        noDueDate: "ไม่มีกำหนดส่ง",
        due: "ครบกำหนด {date}",
        empty: {
          manage: "ยังไม่มีงาน เพิ่มงานเพื่อให้ติดตามความคืบหน้าได้ง่าย",
          view: "ไม่มีงานในเลนนี้",
        },
        reorderAriaLabel: "จัดเรียงงาน {title}",
        normal: "ปกติ",
        priority: {
          low: "ต่ำ",
          normal: "ปกติ",
          high: "สูง",
          urgent: "เร่งด่วน",
        },
        keyboardInstructions: {
          grab: "โฟกัสที่ที่จับลากแล้วกด Enter หรือ Space เพื่อหยิบงาน จากนั้นใช้ปุ่มลูกศรเพื่อย้าย กด Escape เพื่อยกเลิก",
          grabbed:
            "หยิบงานแล้ว ใช้ปุ่มลูกศรเพื่อย้ายภายในคอลัมน์หรือข้ามคอลัมน์ กด Enter เพื่อวาง หรือ Escape เพื่อยกเลิก",
        },
        form: {
          title: "รายละเอียดงาน",
          currentlyIn: "อยู่ใน {column}",
          titleLabel: "ชื่อ",
          priorityLabel: "ความสำคัญ",
          dueDateLabel: "กำหนดส่ง",
          descriptionLabel: "คำอธิบาย",
          selectPriorityPlaceholder: "เลือกความสำคัญ",
          saveChanges: "บันทึกการเปลี่ยนแปลง",
          saving: "กำลังบันทึก…",
          saveDueDate: "บันทึกกำหนดส่ง",
          savingDueDate: "กำลังบันทึก…",
          clearDueDate: "ล้างวันที่",
          descriptionPlaceholder: "เพิ่มบริบทหรือขั้นตอนถัดไปสำหรับงานนี้",
        },
        lanes: {
          tasks: "งาน",
          todo: "ต้องทำ",
          inProgress: "กำลังทำ",
          review: "ตรวจสอบ",
          done: "เสร็จแล้ว",
          notSet: "ยังไม่ตั้งค่า",
        },
        laneDescriptions: {
          todo: "งานสนับสนุนใหม่หรือยังไม่ได้มอบหมาย",
          inProgress: "ทีมดูแลกำลังดำเนินงานเหล่านี้อยู่",
          done: "งานและการติดตามผลที่เพิ่งเสร็จสิ้น",
        },
        summary: {
          lane: "เลน",
          assignee: "ผู้รับผิดชอบ",
          dueDate: "กำหนดส่ง",
          priority: "ความสำคัญ",
          notSet: "ยังไม่ตั้งค่า",
        },
        activity: {
          title: "ประวัติกิจกรรม",
          loading: "กำลังโหลดกิจกรรม…",
          empty: "ยังไม่มีประวัติกิจกรรม",
        },
        assignSelf: "มอบหมายให้ฉัน",
        clearAssignee: "ล้างผู้รับผิดชอบ",
        readOnly: {
          titleLabel: "ชื่อเรื่อง",
          descriptionLabel: "คำอธิบาย",
          noDetails: "ยังไม่มีรายละเอียดเพิ่มเติม",
          notice:
            "คุณสามารถดูงานนี้ได้ แต่เฉพาะสมาชิกทีมผู้ดูแลที่มีสิทธิ์ระดับจัดการเท่านั้นที่สามารถแก้ไขได้",
        },
        errors: {
          "patient-id-required": "ต้องระบุรหัสผู้ป่วย",
          "permission-denied": "คุณไม่มีสิทธิ์จัดการงาน",
          "title-required": "ต้องระบุชื่องาน",
          "invalid-column": "คอลัมน์ไม่ถูกต้อง",
          "invalid-due-date": "กำหนดส่งไม่ถูกต้อง",
          "invalid-assignment": "การมอบหมายไม่ถูกต้อง",
          "task-id-required": "ต้องระบุรหัสงาน",
          "invalid-description": "คำอธิบายไม่ถูกต้อง",
          "invalid-priority": "ความสำคัญไม่ถูกต้อง",
          "no-changes": "ไม่มีการเปลี่ยนแปลงที่ส่งมา",
          "unsupported-action": "ไม่รองรับการดำเนินการนี้",
        },
        relativeFallback: "เร็ว ๆ นี้",
      },
    },
    access: {
      audit: {
        title: "กิจกรรมล่าสุด",
        timeframeLabel: "ช่วงเวลา",
        timeframePlaceholder: "ช่วงเวลา",
        filterLabel: "ตัวกรอง",
        filterPlaceholder: "กิจกรรมทั้งหมด",
        timeframes: {
          all: "ทั้งหมด",
          "24h": "24 ชั่วโมงที่ผ่านมา",
          "7d": "7 วันที่ผ่านมา",
          "30d": "30 วันที่ผ่านมา",
        },
        filters: {
          all: "กิจกรรมทั้งหมด",
        },
        empty: {
          none: "ยังไม่มีกิจกรรมในพื้นที่ทำงาน",
          filtered: "ไม่มีกิจกรรมที่ตรงกับตัวกรองของคุณ",
        },
        actorFallback: "ระบบ",
        actions: {
          showMore: "แสดงเพิ่มเติม",
          showLess: "แสดงน้อยลง",
        },
        roles: {
          admin: "ผู้ดูแลระบบ",
          patient: "ผู้ป่วย",
          supportTeam: "ผู้ดูแล",
          unknown: "ไม่ทราบ",
        },
        resourceTypes: {
          patient_workspace: "พื้นที่ทำงานผู้ป่วย",
          document: "เอกสาร",
          message: "ข้อความ",
          message_thread: "ห้องแชท",
          task: "งาน",
          caregiver_access: "การเข้าถึงของผู้ดูแล",
          audit_log: "บันทึกการตรวจสอบ",
          data_campaign: "แคมเปญข้อมูล",
          credits: "เครดิต",
        },
      },
      relativeFallback: "เมื่อเร็วๆ นี้",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "เกี่ยวกับเรา | {app}",
        description:
          "เรียนรู้เกี่ยวกับ Polaris และภารกิจของเราในการเสริมพลังให้ผู้ป่วยและผู้ดูแลด้วยเครื่องมือจัดการสุขภาพที่ขับเคลื่อนด้วย AI",
      },
      hero: {
        title: "เกี่ยวกับ Polaris",
        description: "เสริมพลังให้ผู้ป่วยและผู้ดูแลในการนำทางเส้นทางการดูแลสุขภาพอย่างมั่นใจ",
      },
      mission: {
        title: "ภารกิจของเรา",
        content:
          "Polaris ก่อตั้งขึ้นด้วยภารกิจที่เรียบง่ายแต่ทรงพลัง: ช่วยให้ผู้ป่วยและคนที่รักสามารถควบคุมเส้นทางการดูแลสุขภาพของตนเองได้ เราเชื่อว่าทุกคนสมควรได้รับเครื่องมือที่ทำให้การจัดการข้อมูลสุขภาพง่ายขึ้น เป็นระเบียบมากขึ้น และไม่รู้สึกหนักใจ",
      },
      story: {
        title: "เรื่องราวของเรา",
        content:
          "เกิดจากประสบการณ์ส่วนตัวในการนำทางระบบสาธารณสุขที่ซับซ้อน Polaris ถูกสร้างขึ้นเพื่อเชื่อมช่องว่างระหว่างผู้ป่วย ผู้ดูแล และบุคลากรทางการแพทย์ เราเข้าใจความท้าทายในการจัดการเวชระเบียน การประสานงานการดูแล และการตัดสินใจอย่างมีข้อมูลในช่วงเวลาที่ยากลำบาก",
      },
      values: {
        title: "ค่านิยมของเรา",
        items: [
          {
            title: "ยึดผู้ป่วยเป็นศูนย์กลาง",
            description:
              "ทุกสิ่งที่เราสร้างเริ่มต้นที่ผู้ป่วย ความต้องการ ความเป็นส่วนตัว และความกินดีอยู่ดีของคุณคือหัวใจสำคัญของทุกการตัดสินใจที่เราทำ",
          },
          {
            title: "ความเป็นส่วนตัวต้องมาก่อน",
            description:
              "ข้อมูลสุขภาพของคุณเป็นสิ่งศักดิ์สิทธิ์ เราใช้มาตรการรักษาความปลอดภัยชั้นนำของอุตสาหกรรม และไม่เคยขายหรือแบ่งปันข้อมูลส่วนบุคคลของคุณ",
          },
          {
            title: "นวัตกรรมที่เข้าถึงได้",
            description:
              "เราใช้ประโยชน์จากเทคโนโลยี AI ที่ล้ำสมัยเพื่อให้ข้อมูลสุขภาพที่ซับซ้อนเข้าใจง่ายและนำไปปฏิบัติได้จริงสำหรับทุกคน",
          },
          {
            title: "การสนับสนุนด้วยความเข้าใจ",
            description:
              "เรารู้ว่าการดูแลสุขภาพอาจเป็นเรื่องที่น่าหนักใจ แพลตฟอร์มของเราได้รับการออกแบบมาเพื่อลดความเครียดและสร้างความชัดเจนเมื่อคุณต้องการมากที่สุด",
          },
        ],
      },
      team: {
        title: "ทีมของเรา",
        content:
          "Polaris สร้างขึ้นโดยทีมงานที่ทุ่มเทซึ่งประกอบด้วยบุคลากรทางการแพทย์ วิศวกร และนักออกแบบที่มีความหลงใหลในการปรับปรุงผลลัพธ์ของผู้ป่วยผ่านเทคโนโลยี",
      },
      cta: {
        title: "ร่วมเดินทางไปกับเรา",
        description: "เริ่มจัดการข้อมูลสุขภาพของคุณอย่างมั่นใจวันนี้",
        button: "เริ่มต้นใช้งานฟรี",
      },
    },
    contact: {
      meta: {
        title: "ติดต่อเรา | {app}",
        description:
          "ติดต่อทีม Polaris เราพร้อมช่วยเหลือคำถาม ข้อเสนอแนะ และการสนับสนุน",
      },
      hero: {
        title: "ติดต่อเรา",
        description: "มีคำถามหรือข้อเสนอแนะ? เรายินดีรับฟัง",
      },
      email: {
        title: "อีเมลสนับสนุน",
        description: "สำหรับสอบถามทั่วไปและการสนับสนุน",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "ปัญหาด้านความปลอดภัย",
        description: "รายงานช่องโหว่ด้านความปลอดภัย",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "เวลาตอบกลับ",
        description:
          "โดยปกติเราจะตอบกลับภายใน 24-48 ชั่วโมงทำการ สำหรับเรื่องเร่งด่วน กรุณาระบุในหัวข้ออีเมล",
      },
      company: {
        title: "ข้อมูลบริษัท",
        name: "DPATH PTE. LTD.",
        location: "สิงคโปร์",
      },
    },
    help: {
      meta: {
        title: "ศูนย์ช่วยเหลือ | {app}",
        description:
          "ค้นหาคำตอบสำหรับคำถามที่พบบ่อยเกี่ยวกับการใช้ Polaris ในการจัดการเวชระเบียนและการประสานงานการดูแล",
      },
      hero: {
        title: "ศูนย์ช่วยเหลือ",
        description:
          "ค้นหาคำตอบสำหรับคำถามที่พบบ่อยและเรียนรู้วิธีใช้ Polaris ให้เกิดประโยชน์สูงสุด",
      },
      categories: {
        all: "ทั้งหมด",
        gettingStarted: "เริ่มต้นใช้งาน",
        documents: "เอกสารและเวชระเบียน",
        caregivers: "ผู้ดูแล",
        aiFeatures: "ฟีเจอร์ AI",
        privacy: "ความเป็นส่วนตัวและความปลอดภัย",
        account: "การจัดการบัญชี",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Polaris คืออะไร?",
          answer:
            "Polaris คือแพลตฟอร์มการจัดการด้านสุขภาพที่ช่วยให้ผู้ป่วยและผู้ดูแลจัดระเบียบเวชระเบียน ประสานงานการดูแล และรับข้อมูลเชิงลึกจากเอกสารสุขภาพโดยใช้เทคโนโลยี AI",
        },
        {
          category: "gettingStarted",
          question: "ฉันจะสร้างบัญชีได้อย่างไร?",
          answer:
            "คลิกที่ 'เริ่มต้นใช้งานฟรี' บนหน้าแรกของเรา จากนั้นลงทะเบียนโดยใช้ที่อยู่อีเมลหรือบัญชี Google ของคุณ คุณจะต้องยืนยันอีเมลและกรอกข้อมูลโปรไฟล์ให้ครบถ้วนเพื่อเริ่มต้นใช้งาน",
        },
        {
          category: "gettingStarted",
          question: "Polaris ใช้งานฟรีหรือไม่?",
          answer:
            "Polaris มีระดับการใช้งานฟรีพร้อมฟีเจอร์ที่จำเป็น สำหรับฟีเจอร์พรีเมียมและเครดิตการวิเคราะห์ AI เพิ่มเติมนั้นมีให้บริการผ่านแผนบริการแบบชำระเงินของเรา",
        },
        {
          category: "documents",
          question: "ฉันสามารถอัปโหลดเอกสารประเภทใดได้บ้าง?",
          answer:
            "คุณสามารถอัปโหลดเอกสารทางการแพทย์ต่างๆ ได้ รวมถึงผลแล็บ รายงานผลเอกซเรย์/สแกน รายงานผลทางพยาธิวิทยา บันทึกทางคลินิก และอื่นๆ เรารองรับไฟล์ PDF, รูปภาพ (JPG, PNG) และรูปแบบเอกสารทั่วไป",
        },
        {
          category: "documents",
          question: "Polaris ประมวลผลเอกสารของฉันอย่างไร?",
          answer:
            "AI ของเราจะวิเคราะห์เอกสารที่คุณอัปโหลดเพื่อดึงข้อมูลสำคัญ เช่น ค่าบ่งชี้ทางชีวภาพ การวินิจฉัย และรายละเอียดการรักษา ข้อมูลนี้จะถูกจัดระเบียบลงในไทม์ไลน์สุขภาพของคุณเพื่อให้ง่ายต่อการอ้างอิง",
        },
        {
          category: "caregivers",
          question: "ฉันจะเชิญผู้ดูแลมาที่บัญชีของฉันได้อย่างไร?",
          answer:
            "ไปที่แดชบอร์ดของคุณ ไปที่ส่วนผู้ดูแล แล้วคลิก 'เชิญผู้ดูแล' ป้อนที่อยู่อีเมลของพวกเขาและเลือกระดับการอนุญาต พวกเขาจะได้รับคำเชิญให้เข้าร่วมทีมดูแลของคุณ",
        },
        {
          category: "caregivers",
          question: "ฉันสามารถให้สิทธิ์อะไรแก่ผู้ดูแลได้บ้าง?",
          answer:
            "คุณสามารถให้สิทธิ์การเข้าถึงแบบดูอย่างเดียว (เพื่อดูระเบียนของคุณ) หรือสิทธิ์การเข้าถึงเพื่อจัดการ (เพื่ออัปโหลดเอกสารและจัดการงาน) คุณควบคุมสิ่งที่ผู้ดูแลแต่ละคนสามารถเห็นและทำได้โดยละเอียด",
        },
        {
          category: "aiFeatures",
          question: "Polaris มีฟีเจอร์ AI อะไรบ้าง?",
          answer:
            "Polaris ใช้ AI เพื่อดึงข้อมูลจากเอกสาร จับคู่แนวทางปฏิบัติทางคลินิก ค้นหาการทดสอบทางคลินิกที่เกี่ยวข้อง ให้ความเห็นที่สอง และตอบคำถามเกี่ยวกับเวชระเบียนของคุณผ่านผู้ช่วย AI ของเรา",
        },
        {
          category: "aiFeatures",
          question: "การวิเคราะห์ของ AI แม่นยำแค่ไหน?",
          answer:
            "แม้ว่า AI ของเราจะมีความสามารถสูง แต่ก็ถูกออกแบบมาเพื่อช่วยเหลือ ไม่ใช่เพื่อทดแทนบุคลากรทางการแพทย์ โปรดตรวจสอบข้อมูลเชิงลึกที่ AI สร้างขึ้นกับผู้ให้บริการด้านสุขภาพของคุณและเวชระเบียนต้นฉบับเสมอ",
        },
        {
          category: "privacy",
          question: "ข้อมูลสุขภาพของฉันได้รับการคุ้มครองอย่างไร?",
          answer:
            "เราใช้มาตรการรักษาความปลอดภัยชั้นนำของอุตสาหกรรม รวมถึงการเข้ารหัสข้อมูลขณะจัดเก็บและขณะรับส่ง การควบคุมการเข้าถึงตามบทบาท และการบันทึกการตรวจสอบที่ครอบคลุม ข้อมูลของคุณจะไม่ถูกขายหรือแบ่งปันเพื่อวัตถุประสงค์ทางการตลาด",
        },
        {
          category: "privacy",
          question: "ใครสามารถเห็นข้อมูลสุขภาพของฉันได้บ้าง?",
          answer:
            "มีเพียงคุณและผู้ดูแลที่คุณเชิญโดยตรงเท่านั้นที่สามารถเข้าถึงข้อมูลสุขภาพของคุณได้ คุณมีสิทธิ์ควบคุมการอนุญาตอย่างเต็มที่และสามารถยกเลิกการเข้าถึงได้ทุกเมื่อ",
        },
        {
          category: "account",
          question: "ฉันจะลบบัญชีของฉันได้อย่างไร?",
          answer:
            "คุณสามารถลบบัญชีของคุณได้จากหน้าการตั้งค่า ซึ่งจะเป็นการลบข้อมูลของคุณออกจากระบบของเราอย่างถาวร โดยเป็นไปตามข้อกำหนดทางกฎหมายในการเก็บรักษาข้อมูล",
        },
        {
          category: "account",
          question: "ฉันสามารถส่งออกข้อมูลของฉันได้หรือไม่?",
          answer:
            "ใช่ คุณสามารถส่งออกเวชระเบียนและข้อมูลของคุณได้จากหน้าการตั้งค่า เรารองรับรูปแบบการส่งออกที่หลากหลายเพื่อให้คุณสามารถเข้าถึงข้อมูลของคุณได้เสมอ",
        },
      ],
      contact: {
        title: "ยังต้องการความช่วยเหลือ?",
        description: "หากคุณไม่พบคำตอบที่ต้องการ ทีมสนับสนุนของเราพร้อมช่วยเหลือ",
        button: "ติดต่อฝ่ายสนับสนุน",
      },
    },
    features: {
      meta: {
        title: "คุณสมบัติของแพลตฟอร์ม | {app}",
        description:
          "สำรวจคุณสมบัติการจัดการสุขภาพขั้นสูงของ Polaris ตั้งแต่การดึงข้อมูลบันทึกด้วย AI ไปจนถึงการจับคู่การทดลองทางคลินิก",
      },
      hero: {
        title: "เครื่องมือที่ทรงพลังเพื่อสุขภาพที่ดีกว่า",
        description:
          "Polaris ผสมผสาน AI ที่ล้ำสมัยเข้ากับการออกแบบที่ใช้งานง่าย เพื่อช่วยให้คุณและผู้ดูแลจัดการทุกด้านของการเดินทางเพื่อสุขภาพของคุณ",
      },
      sections: [
        {
          id: "health-records",
          title: "บันทึกสุขภาพอัจฉริยะ",
          description:
            "เปลี่ยนเอกสารทางการแพทย์ที่กระจัดกระจายให้เป็นประวัติสุขภาพที่มีโครงสร้างและค้นหาได้",
          items: [
            {
              title: "การดึงข้อมูลด้วย AI อัจฉริยะ",
              description:
                "ดึงข้อมูลการวินิจฉัย การรักษา และวันที่รายงานจากไฟล์ PDF และรูปภาพโดยอัตโนมัติด้วยความแม่นยำสูง",
            },
            {
              title: "การติดตามตัวบ่งชี้ทางชีวภาพ",
              description:
                "แสดงผลการแล็บเมื่อเวลาผ่านไปพร้อมการปรับมาตรฐานหน่วยอัตโนมัติและการแจ้งเตือนช่วงอ้างอิง",
            },
            {
              title: "ไทม์ไลน์ที่รวมเป็นหนึ่ง",
              description:
                "ดูประวัติการรักษาทั้งหมดของคุณในมุมมองลำดับเวลาเดียวที่สร้างขึ้นใหม่จากบันทึกของคุณ",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "การสนับสนุนการตัดสินใจทางคลินิก",
          description:
            "ใช้ประโยชน์จาก AI ขั้นสูงเพื่อทำความเข้าใจการวินิจฉัยของคุณและสำรวจทางเลือกในการรักษา",
          items: [
            {
              title: "การจับคู่แนวทาง NCCN",
              description:
                "ดูว่าโปรไฟล์ของคุณสอดคล้องกับโปรโตคอลการดูแลมาตรฐานจาก National Comprehensive Cancer Network อย่างไร",
            },
            {
              title: "คณะกรรมการเนื้องอกระดับโมเลกุล",
              description:
                "การวิเคราะห์เชิงลึกของรายงานพยาธิวิทยาและจีโนมิกส์ด้วยการอ้างอิงจาก Google Search สำหรับการวิจัยล่าสุด",
            },
            {
              title: "ความเห็นที่สองโดย AI",
              description:
                "รับการตรวจสอบบันทึกของคุณอย่างครอบคลุมเพื่อระบุข้อมูลเชิงลึกที่อาจถูกมองข้ามหรือทางเลือกอื่น ๆ",
            },
          ],
        },
        {
          id: "collaboration",
          title: "การทำงานร่วมกันของทีมดูแล",
          description: "ติดต่อกับบุคคลที่มีความสำคัญที่สุดในการเดินทางเพื่อสุขภาพของคุณ",
          items: [
            {
              title: "การส่งข้อความที่ปลอดภัย",
              description:
                "การสนทนาแบบเธรดในพอร์ทัลกับกลุ่มผู้ดูแลที่คุณอนุญาต โดยการแจ้งเตือนทางอีเมลจะไม่ใส่เนื้อหาข้อความ",
            },
            {
              title: "กลุ่มผู้ดูแล",
              description:
                "เชิญครอบครัวและเพื่อน ๆ เข้ามาดูบันทึก จัดการงาน และประสานงานการดูแลแบบเรียลไทม์",
            },
            {
              title: "การประสานงานงาน",
              description:
                "แชร์การแจ้งเตือนการทานยา การติดตามการนัดหมาย และแผนการดูแลที่ประสานกัน",
            },
          ],
        },
        {
          id: "research",
          title: "การวิจัยและการทดลอง",
          description: "เข้าถึงความก้าวหน้าทางการแพทย์ล่าสุดและโอกาสในการวิจัยทางคลินิก",
          items: [
            {
              title: "การจับคู่การทดลอง",
              description:
                "การคัดกรองอัตโนมัติกับ ClinicalTrials.gov เพื่อค้นหาการวิจัยที่เกี่ยวข้องกับโปรไฟล์ของคุณ",
            },
            {
              title: "การค้นหาเชิงลึก",
              description:
                "เวิร์กโฟลว์การวิจัยแบบเอเจนต์ที่สังเคราะห์วรรณกรรมทางการแพทย์เพื่อตอบคำถามสุขภาพที่ซับซ้อน",
            },
            {
              title: "โปรแกรมรางวัล",
              description:
                "ร่วมบริจาคข้อมูลที่ไม่ระบุตัวตนเพื่อการวิจัยและรับรางวัลในขณะที่ช่วยขับเคลื่อนวิทยาศาสตร์การแพทย์",
            },
          ],
        },
      ],
      security: {
        title: "ความปลอดภัยที่คุณไว้วางใจได้",
        description:
          "ข้อมูลสุขภาพของคุณเป็นข้อมูลที่ละเอียดอ่อน และเราดูแลด้วยมาตรฐานการป้องกันสูงสุด",
        items: [
          {
            title: "การปกปิดข้อมูล PHI",
            description:
              "การปกปิดข้อมูลระบุตัวตนบุคคลโดยอัตโนมัติระหว่างการประมวลผลด้วย AI เพื่อปกป้องความเป็นส่วนตัวของคุณ",
          },
          {
            title: "การเข้ารหัส",
            description:
              "TLS ปกป้องการรับส่งข้อมูลผ่านเครือข่าย ส่วนการปกป้องพื้นที่จัดเก็บขึ้นอยู่กับโครงสร้างพื้นฐานที่กำหนดค่าและต้องตรวจสอบในแต่ละการติดตั้ง",
          },
          {
            title: "บันทึกการตรวจสอบฉบับเต็ม",
            description:
              "การติดตามการเข้าถึงและการแก้ไขบันทึกสุขภาพของคุณทุกครั้งอย่างโปร่งใส",
          },
        ],
      },
      cta: {
        title: "พร้อมที่จะควบคุมสุขภาพของคุณหรือยัง?",
        description:
          "เข้าร่วมกับผู้ป่วยและผู้ดูแลนับพันที่ใช้ Polaris เพื่อนำทางเส้นทางสุขภาพด้วยความมั่นใจ",
        button: "เริ่มต้นใช้งานทันที",
      },
    },
    pricing: {
      meta: {
        title: "ราคา | {app}",
        description:
          "ดูรายละเอียดจำนวนเครดิตที่ Polaris เรียกเก็บสำหรับฟีเจอร์ AI พื้นฐานและขั้นสูง",
      },
      hero: {
        badge: "ราคาเครดิต",
        title: "ค่าใช้จ่ายเครดิตที่ชัดเจนสำหรับทุกฟีเจอร์",
        description: "ทราบค่าใช้จ่ายก่อนที่คุณจะเริ่มใช้งานเวิร์กโฟลว์ AI พื้นฐานหรือขั้นสูง",
      },
      summary: {
        title: "มูลค่าเครดิต",
        pricePerCreditTemplate: "1 เครดิต = {price}",
        advancedRunTemplate: "{credits} เครดิต (การประมวลผลขั้นสูง) = {price}",
        bullets: {
          cached: "การดูผลลัพธ์ที่แคชไว้ฟรีเสมอ",
          refund: "คืนเครดิตเต็มจำนวนหากการวิเคราะห์ล้มเหลว",
          neverExpire: "เครดิตที่ซื้อไม่มีวันหมดอายุ",
        },
      },
      labels: {
        credits: {
          singular: "1 เครดิต",
          pluralTemplate: "{count} เครดิต",
        },
        estimatedCostTemplate: "ค่าใช้จ่ายโดยประมาณ: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "ฟีเจอร์พื้นฐาน",
          description: "เวิร์กโฟลว์การนำเข้าข้อมูลหลักที่จัดระเบียบบันทึกของคุณเพื่อการวิเคราะห์",
          items: {
            documentUpload: {
              title: "การอัปโหลดและประมวลผลเอกสาร",
              description:
                "เรียกเก็บเงินครั้งเดียวต่อเอกสารที่อัปโหลดซึ่งเข้าสู่การดึงข้อมูลโดย AI",
              unit: "ต่อเอกสาร",
            },
          },
        },
        advanced: {
          title: "ฟีเจอร์ขั้นสูง",
          description:
            "บริการ AI ที่มีบริบทสูงขึ้นสำหรับการวางแผนการดูแลและการตัดสินใจด้านการวิจัย",
          items: {
            guidelineAnalysis: {
              title: "การวิเคราะห์แนวทางปฏิบัติ",
              description: "ดำเนินการตีความแนวทางปฏิบัติจากบันทึกล่าสุดของคุณ",
              unit: "ต่อการประมวลผล",
            },
            guidelineSuggestions: {
              title: "คำแนะนำตามแนวทางปฏิบัติ",
              description: "สร้างคำแนะนำขั้นตอนถัดไปที่ขับเคลื่อนด้วย AI จากโปรไฟล์ของคุณ",
              unit: "ต่อการประมวลผล",
            },
            secondOpinion: {
              title: "ความเห็นที่สอง",
              description: "สร้างสรุปความเห็นที่สองสำหรับแผนการดูแลปัจจุบันของคุณ",
              unit: "ต่อรายงาน",
            },
            trialMatching: {
              title: "การจับคู่หรือประเมินการทดลองทางคลินิก",
              description: "จับคู่การทดลองและประเมินความเหมาะสมสำหรับการทดลองที่เลือก",
              unit: "ต่อการประมวลผล",
            },
            deepSearch: {
              title: "Deep Search",
              description: "ดำเนินการวิจัยทางการแพทย์หลายขั้นตอนผ่านบันทึกและหลักฐาน",
              unit: "ต่อรายงาน",
            },
            molecularTumorBoard: {
              title: "Molecular Tumor Board",
              description: "สร้างรายงานการตีความพยาธิวิทยาเชิงโมเลกุล",
              unit: "ต่อรายงาน",
            },
          },
        },
      },
      cta: {
        title: "พร้อมที่จะเริ่มต้นหรือยัง?",
        description: "สร้างบัญชีเพื่อใช้เครดิตทดลองใช้ก่อน จากนั้นจึงเพิ่มเครดิตได้ทุกเมื่อ",
        primary: "เริ่มต้นใช้งาน",
        secondary: "ติดต่อฝ่ายสนับสนุน",
      },
    },
  },
};

Object.assign(th.common!.actions!, {
  sort: "เรียงลำดับ",
});

Object.assign(th.common!.patientContextSnapshot!.headings!, {
  patientDemographics: "## ข้อมูลประชากรของผู้ป่วย",
  clinicalEntities: "## รายการข้อมูลทางคลินิก (จากเอกสาร)",
});

Object.assign(th.common!.patientContextSnapshot!.tables!.biomarkers!.headers!, {
  range: "ช่วงค่า",
});

th.common!.patientContextSnapshot!.profile = {
  primaryDiagnosis: "การวินิจฉัยหลัก",
  stage: "ระยะโรค",
  dateOfBirth: "วันเดือนปีเกิด",
  careFacility: "สถานพยาบาล",
  oncologyLead: "แพทย์มะเร็งวิทยาหลัก",
};

th.common!.patientContextSnapshot!.entities = {
  diagnoses: "การวินิจฉัย",
  treatments: "การรักษา",
  medications: "ยา",
};

th.common!.patientContextSnapshot!.labels = {
  clinicalImplications: "นัยสำคัญทางคลินิก",
};

Object.assign(th.validation!.patientInsights!, {
  valueTooLong: "ค่ายาวเกินไป (สูงสุด 500 อักขระ)",
  idRequired: "ต้องระบุ ID",
  eventTypeInvalid: "เลือกประเภทเหตุการณ์ที่ถูกต้อง",
  titleRequired: "ต้องระบุชื่อเรื่อง",
  titleTooLong: "ชื่อเรื่องยาวเกินไป (สูงสุด 200 อักขระ)",
  descriptionTooLong: "คำอธิบายยาวเกินไป (สูงสุด 1000 อักขระ)",
});

Object.assign(th.admin!.caregivers!, {
  professional: "ผู้เชี่ยวชาญ",
  professionalBadge: "โปร",
  notProfessional: "ไม่ใช่ผู้เชี่ยวชาญ",
});

Object.assign(th.admin!.caregivers!.detail!, {
  professionalLabel: "สมาชิกภาพ",
  professionalGrantedByTemplate: "มอบโดย {name} เมื่อ {date}",
});

Object.assign(th.admin!.caregivers!.edit!, {
  professionalMembership: "สมาชิกภาพผู้เชี่ยวชาญ",
  professionalMembershipDescription:
    "มอบสิทธิ์เข้าถึงเครื่องมือสำหรับผู้เชี่ยวชาญโดยเฉพาะ (การส่งออก HIS/EMR และรายงานความรู้สำหรับผู้ป่วย)",
});

Object.assign(th.admin!.caregivers!.table!.columns!, {
  professional: "ผู้เชี่ยวชาญ",
});

th.admin!.caregivers!.table!.filters = {
  professional: "ผู้เชี่ยวชาญ",
  professionalBadge: "โปร",
  notProfessional: "ไม่ใช่ผู้เชี่ยวชาญ",
};

Object.assign(th.dashboard!.explore!, {
  hisExport: "ข้อมูลทางคลินิกสำหรับ EMR",
  hisExportDescription:
    "สร้างข้อมูลทางคลินิกแบบมีโครงสร้างและบันทึกเชิงบรรยายสำหรับระบบ HIS/EMR",
  hisExportRequiresGuideline: "เรียกใช้การวิเคราะห์แนวทางก่อนเพื่อเปิดใช้งานฟีเจอร์นี้",
  hisExportGuidelineDate: "อ้างอิงจากการวิเคราะห์แนวทางเมื่อ {date}",
  patientEducation: "รายงานความรู้สำหรับผู้ป่วย",
  patientEducationDescription: "สร้างรายงานภาษาง่ายสำหรับให้ผู้ป่วยนำกลับบ้าน",
  proFeatureCost: "{credits} เครดิต",
  copyToClipboard: "คัดลอกไปยังคลิปบอร์ด",
  copiedToClipboard: "คัดลอกแล้ว!",
  downloadPdf: "ดาวน์โหลด PDF",
});

th.dashboard!.explore!.hisExportFields = {
  diagnosis: "การวินิจฉัย",
  staging: "การจัดระยะโรค",
  treatmentPlan: "แผนการรักษา",
  medications: "ยา",
  biomarkers: "ตัวบ่งชี้ชีวภาพ",
  narrative: "บันทึกเชิงบรรยาย",
};

Object.assign(th.dashboard!.documents!.detail!.tabs!, {
  summary: "สรุป",
});

th.dashboard!.trials!.matching!.progressPhases = {
  waiting: "กำลังเตรียมคำขอจับคู่ของคุณ…",
  searching: "กำลังค้นหาการศึกษาที่เกี่ยวข้องใน ClinicalTrials.gov…",
  analyzing: "กำลังวิเคราะห์การทดลอง {count} รายการเทียบกับโปรไฟล์ของคุณ…",
  saving: "กำลังสรุปผลลัพธ์…",
  done: "จับคู่เสร็จสมบูรณ์",
  error: "เกิดข้อผิดพลาดระหว่างการจับคู่",
};

th.supportWorkspace!.summary!.messages!.unreadTemplate =
  "มีข้อความ{suffix}ที่ยังไม่อ่าน {count} รายการรอการตอบกลับ";

th.dashboard!.selfReports!.page!.countTemplate = "พบรายงาน {count} ฉบับ{s}";
th.dashboard!.trials!.grouping!.trialCount = "{count} การทดลองทางคลินิก{s}";
th.dashboard!.trials!.payment!.availableCredits = "มีเครดิต {count} เครดิต{s}";
th.dashboard!.trials!.payment!.freeRunsLeft =
  "เหลือเครดิตฟรี {runs} เครดิต{s_runs} ({credits} เครดิต{s} สำหรับทดลองใช้ฟรี)";
th.dashboard!.secondOpinionPage!.credits!.availableBalance =
  "มีเครดิต {balance} เครดิต{s} พร้อมใช้";
th.dashboard!.secondOpinionPage!.credits!.freeTrialRemaining =
  "เหลือเครดิตฟรี {remaining} เครดิต{s_runs} ({total} เครดิต{s_credits} สำหรับทดลองใช้ฟรี)";
th.dashboard!.deepSearch!.credits!.available = "มีเครดิต {count} เครดิต{s}";
th.dashboard!.deepSearch!.credits!.freeTrial =
  "เหลือเครดิตฟรี {runs} เครดิต{s_runs} ({credits} เครดิต{s_credits} สำหรับทดลองใช้ฟรี)";

th.staticPages!.pricing!.tiers!.advanced!.items!.deepSearch!.title =
  "การค้นหาเชิงลึก";
th.staticPages!.pricing!.tiers!.advanced!.items!.molecularTumorBoard!.title =
  "คณะกรรมการเนื้องอกระดับโมเลกุล";

// Lab result document intelligence copy.
Object.assign(th.common!.patientContextSnapshot!.headings!, {
  labResults: "## ผลแล็บ",
  cancerBiomarkers: "## ตัวบ่งชี้มะเร็ง",
});

th.common!.patientContextSnapshot!.tables!.labResults = {
  headers: {
    test: "การทดสอบ",
    value: "ค่า",
    range: "ช่วง",
    category: "หมวดหมู่",
    relevance: "ความเกี่ยวข้อง",
    flagged: "ถูกทำเครื่องหมาย",
    observed: "วันที่ตรวจ",
  },
};

Object.assign(th.dashboard!.biomarkers!.header!, {
  showingTemplate:
    "แสดงผลลัพธ์ {results} รายการ · รวม {readings} รายการ · {flagged} รายการอยู่นอกช่วงปกติ",
});

Object.assign(th.dashboard!.biomarkers!.table!, {
  test: "การทดสอบ",
});

Object.assign(th.dashboard!.biomarkers!.assistantSummary!, {
  emptyNoNumeric:
    "ยังไม่มีแนวโน้มผลแล็บแบบตัวเลขให้แสดง เพิ่มค่าผลแล็บที่เป็นตัวเลขเพื่อดูแนวโน้ม",
  emptyNoReadings:
    "ยังไม่มีการบันทึกผลแล็บ เพิ่มค่าผลแล็บรายการแรกเพื่อให้ผู้ช่วยแสดงแนวโน้มและการแจ้งเตือน",
  flaggedOneTemplate:
    "Polaris ทำเครื่องหมายผลแล็บ 1 รายการ {biomarker} วัดได้ {value}{unit}{dateLabel}",
  flaggedManyTemplate:
    "Polaris ทำเครื่องหมายผลแล็บ {count} รายการ {biomarker} วัดได้ {value}{unit}{dateLabel}",
  inRangeOneTemplate:
    "ผลแล็บนี้มีแนวโน้มอยู่ในช่วง ล่าสุด {biomarker} บันทึกไว้ที่ {value}{unit}{dateLabel}",
  inRangeManyTemplate:
    "ผลแล็บแบบตัวเลขทั้ง {count} รายการมีแนวโน้มอยู่ในช่วง ล่าสุด {biomarker} บันทึกไว้ที่ {value}{unit}{dateLabel}",
});

Object.assign(th.dashboard!.biomarkers!.dialog!, {
  title: "เพิ่มผลแล็บ",
  description: "บันทึกผลแล็บเพื่อให้แนวโน้มเป็นปัจจุบันและเปรียบเทียบกับช่วงอ้างอิง",
});

Object.assign(th.dashboard!.biomarkers!.dialog!.form!, {
  biomarkerLabel: "การทดสอบ",
  biomarkerPlaceholder: "เช่น ฮีโมโกลบิน หรือ CA 125",
});

Object.assign(th.dashboard!.biomarkers!.toasts!, {
  saved: "บันทึกผลแล็บแล้ว",
  saveError: "ไม่สามารถบันทึกผลแล็บนี้ได้ ลองอีกครั้ง",
});

Object.assign(th.dashboard!.biomarkers!.categories!, {
  needsAttention: {
    title: "ต้องติดตาม",
    description: "ผลแล็บที่อยู่นอกช่วงอ้างอิงหรือถูกทำเครื่องหมายว่าผิดปกติ",
  },
  cancerBiomarkers: {
    title: "ตัวบ่งชี้มะเร็ง",
    description: "ตัวบ่งชี้เนื้องอก การทดสอบระดับโมเลกุล และผลอื่นที่เกี่ยวข้องกับมะเร็ง",
  },
  treatmentMonitoring: {
    title: "การติดตามการรักษา",
    description: "การทดสอบที่ใช้ติดตามความปลอดภัยและการตอบสนองระหว่างการรักษามะเร็ง",
  },
  otherRelevant: {
    title: "ผลลัพธ์ที่เกี่ยวข้องอื่น",
    description: "ผลแล็บอื่นที่อาจมีผลต่อแผนการดูแลหรือการติดตามผล",
  },
});

th.common!.accessibility = {
  skipToMainContent: "ข้ามไปยังเนื้อหาหลัก",
};
th.validation!.patientInsights!.unitRequired = "ต้องระบุหน่วยสำหรับผลลัพธ์ที่เป็นตัวเลข";
Object.assign(th.supportWorkspace!.biomarkers!.table!.status!, {
  notAssessed: "ยังไม่ได้ประเมิน",
  qualitative: "เชิงคุณภาพ",
});
th.dashboard!.explore!.hisExportUnavailable =
  "ยังใช้งานไม่ได้จนกว่าจะมีการตรวจสอบแหล่งข้อมูลและการควบคุมให้แพทย์ที่มีใบอนุญาตตรวจทาน";
th.dashboard!.assistant!.reliability = {
  inputLabel: "ส่งข้อความถึงผู้ช่วยสุขภาพ AI",
  retry: "ลองอีกครั้ง",
  stop: "หยุด",
  incompleteResponse:
    "คำตอบถูกขัดจังหวะและอาจไม่สมบูรณ์ โปรดตรวจสอบอย่างรอบคอบหรือลองอีกครั้ง",
  safetyNotice:
    "Polaris เป็นผู้ช่วย AI ไม่ใช่แพทย์ และไม่มีผู้เฝ้าติดตามแชทนี้ ห้ามใช้ในกรณีฉุกเฉิน หากอาจเป็นเหตุฉุกเฉิน ให้ติดต่อบริการฉุกเฉินในพื้นที่ทันที",
};
th.dashboard!.selfReports!.safetyNotice =
  "Polaris หรือทีมดูแลของคุณไม่ได้เฝ้าติดตามบันทึกเหล่านี้อย่างต่อเนื่อง ห้ามใช้ในกรณีฉุกเฉิน หากอาการอาจเร่งด่วน ให้ติดต่อบริการฉุกเฉินในพื้นที่หรือทีมมะเร็งวิทยาเวรทันที";
th.dashboard!.selfReports!.dialog!.urgent = {
  title: "ขอความช่วยเหลือเร่งด่วนตอนนี้",
  acknowledge: "ฉันเข้าใจ",
};
th.dashboard!.marketplace!.toasts!.exports!.releaseNotApproved =
  "การส่งออกเพื่อการวิจัยถูกพักไว้จนกว่าการตรวจสอบการลบข้อมูลระบุตัวตนโดยอิสระและการทบทวนก่อนเผยแพร่จะเสร็จสิ้น";
Object.assign(th.dashboard!.biomarkers!.assistantSummary!, {
  notAssessedOneTemplate:
    "แหล่งข้อมูลไม่ได้ให้ช่วงอ้างอิง Polaris จึงไม่ได้ประเมินว่า {biomarker} อยู่ในช่วงหรือไม่ ค่าล่าสุด: {value}{unit}{dateLabel}",
  notAssessedManyTemplate:
    "ไม่มีช่วงอ้างอิงจากแหล่งข้อมูลสำหรับผล {count} รายการ Polaris จึงไม่ได้ประเมินว่าอยู่ในช่วงหรือไม่ {biomarker} ล่าสุด: {value}{unit}{dateLabel}",
});
Object.assign(th.dashboard!.biomarkers!.status!, {
  notAssessed: "ยังไม่ได้ประเมิน",
  notAssessedHelper: "แหล่งข้อมูลไม่ได้ให้ช่วงอ้างอิง",
  flagged: "แหล่งข้อมูลทำเครื่องหมาย",
  flaggedHelper: "แหล่งข้อมูลทำเครื่องหมายว่าผลนี้ผิดปกติ",
});
Object.assign(th.dashboard!.explore!.runAll!, {
  verificationReminder: {
    title: "ตรวจสอบข้อมูลที่สกัดแล้ว",
    description:
      "ข้อมูลที่ AI สกัดอาจไม่ครบถ้วนหรือไม่ถูกต้อง โปรดเปรียบเทียบกับเอกสารต้นฉบับก่อนใช้การวิเคราะห์เหล่านี้",
  },
});

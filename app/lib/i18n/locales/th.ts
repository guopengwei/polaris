import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

export const th: TranslationDictionary = {
  languageName: "ไทย",
  common: {
    home: "หน้าหลัก",
    actions: {
      signIn: "เข้าสู่ระบบ",
      signUp: "สมัครสมาชิก",
      getStarted: "เริ่มใช้ฟรี",
      startFreeToday: "เริ่มใช้ฟรีวันนี้",
      seeHowItWorks: "ดูวิธีการทำงาน",
    },
    languageSwitcher: {
      label: "ภาษา",
      placeholder: "เลือกภาษา",
    },
    passwordField: {
      show: "แสดงรหัสผ่าน",
      hide: "ซ่อนรหัสผ่าน",
    },
  },
  landing: {
    hero: {
      badge: "คำแนะนำผ่านการวิจัยและการทดลองทางคลินิก",
      title: "นำทางเส้นทางสุขภาพของคุณด้วยความมั่นใจ",
      highlight: "การเดินทางของคุณ การตัดสินใจของคุณ การสนับสนุนของเรา",
      description:
        "Polaris อยู่ที่นี่เพื่อสนับสนุนคุณและคนที่คุณรัก AI ที่มีความเห็นอกเห็นใจของเรานำเสนอข้อมูลเชิงลึกที่ชัดเจนและเป็นส่วนตัว trao quyềnให้คุณตัดสินใจอย่างมีข้อมูลและมั่นใจเกี่ยวกับสุขภาพของคุณในทุกขั้นตอน",
      primaryCta: "เริ่มต้นการเดินทางของคุณ",
      secondaryCta: "เรียนรู้วิธีที่เราช่วยเหลือ",
      trustBadges: [
        "เริ่มต้นฟรีเสมอ",
        "ไม่ต้องใช้บัตรเครดิต",
        "ความเป็นส่วนตัวของคุณคือสิ่งที่เราให้ความสำคัญสูงสุด",
      ],
    },
    patients: {
      badge: "สำหรับผู้ป่วยและครอบครัว",
      heading: "ค้นพบทางเลือกการรักษาที่ดีกว่าร่วมกัน",
      description:
        "ด้วยการผสมผสานการวิเคราะห์ AI ขั้นสูงเข้ากับความอบอุ่นของเครือข่ายสนับสนุนของคุณ Polaris คือพันธมิตรของคุณตั้งแต่การทำความเข้าใจการวินิจฉัยไปจนถึงการสำรวจการทดลองทางคลินิกที่นำมาซึ่งความหวังใหม่",
      cta: "เริ่มต้นการเดินทางของผู้ป่วยของคุณ",
      features: {
        aiCompanion: {
          title: "เพื่อนร่วมทางสุขภาพ AI ส่วนตัวของคุณ",
          description:
            "เพื่อนร่วมทาง AI ของคุณพร้อมรับฟังและทำความเข้าใจเรื่องราวสุขภาพทั้งหมดของคุณ ช่วยชี้แจงการวิจัย อธิบายผลการทดสอบ เตรียมความพร้อมสำหรับการนัดหมาย และแนะนำคุณอย่างนุ่มนวลไปสู่ทางเลือกการรักษาและการทดลองทางคลินิกที่เป็นส่วนตัว",
        },
        supportTeam: {
          title: "แวดวงการสนับสนุนของคุณ อยู่ใกล้เสมอ",
          description:
            "คุณไม่เคยอยู่คนเดียวในการเดินทางครั้งนี้ เชิญครอบครัวและเพื่อน ๆ มาช่วยจัดการการนัดหมาย ติดตามความคืบหน้า และตัดสินใจเรื่องสำคัญร่วมกับคุณได้อย่างง่ายดาย",
        },
        documentHub: {
          title: "ศูนย์รวมเอกสารที่ปลอดภัยของคุณ",
          description:
            "สถานที่ที่ปลอดภัยและเรียบง่ายในการอัปโหลด จัดระเบียบ และแบ่งปันเอกสารทางการแพทย์ของคุณ ตั้งแต่ผลตรวจทางห้องปฏิบัติการไปจนถึงรายงานภาพถ่ายทางการแพทย์ ทุกอย่างถูกจัดระเบียบและเข้าถึงได้ทุกเมื่อที่คุณต้องการ",
        },
      },
    },
    caregivers: {
      badge: "สำหรับทีมสนับสนุนของคุณ",
      heading: "สนับสนุนคนที่คุณรักด้วยความชัดเจนและความมั่นใจ",
      description:
        "ไม่ว่าคุณจะเป็นสมาชิกในครอบครัว เพื่อน หรือผู้ดูแลมืออาชีพ Polaris มีเครื่องมือและข้อมูลเชิงลึกที่คุณต้องการเพื่อมอบการสนับสนุนที่ดีที่สุดเท่าที่จะเป็นไปได้",
      cta: "เข้าร่วมทีมสนับสนุน",
      features: {
        monitor: {
          title: "มุมมองที่ชัดเจนเกี่ยวกับการเดินทางของพวกเขา",
          description:
            "แดชบอร์ดที่ใช้ร่วมกันเพียงแห่งเดียวจะแสดงสถานะของผู้ป่วยทุกคนที่เชิญคุณ คุณจึงสามารถรับทราบข้อมูลล่าสุดได้อย่างรวดเร็วโดยไม่จำเป็นต้องโทรหรือส่งข้อความ",
        },
        coordinate: {
          title: "การประสานงานการดูแลที่ราบรื่น",
          description:
            "สื่อสารโดยตรงและปลอดภัยกับผู้ป่วย รับข้อมูลอัปเดตตามเวลาจริงเกี่ยวกับอาการ ยา และการนัดหมาย ทั้งหมดในที่เดียว",
        },
        assistant: {
          title: "ผู้ช่วย AI สำหรับทีมของคุณ",
          description:
            "รับข้อมูลเชิงลึกที่ขับเคลื่อนด้วยข้อมูลและการวิเคราะห์แนวโน้มเพื่อเตรียมพร้อมสำหรับการไปพบแพทย์ รู้สึกมั่นใจเมื่อรู้ว่าควรถามคำถามอะไรและจะสนับสนุนพวกเขาได้ดีที่สุดอย่างไร",
        },
      },
    },
    howItWorks: {
      heading: "การเริ่มต้นนั้นง่ายมาก",
      description:
        "ไม่จำเป็นต้องตั้งค่าหรือฝึกอบรมที่ซับซ้อน เพียงไม่กี่ขั้นตอนง่ายๆ ก็เริ่มประสานงานการดูแลได้แล้ว",
      steps: {
        create: {
          step: "1",
          title: "สร้างบัญชีของคุณ",
          description:
            "การสมัครเป็นผู้ป่วยหรือสมาชิกทีมสนับสนุนนั้นรวดเร็วและง่ายดาย ใช้เวลาน้อยกว่าสองนาที",
        },
        connect: {
          step: "2",
          title: "เชื่อมต่อแวดวงการดูแลของคุณ",
          description:
            "ผู้ป่วยสามารถเชิญครอบครัว เพื่อน หรือผู้ดูแลให้เข้าร่วมแวดวงของตนได้ สมาชิกทีมสนับสนุนเพียงแค่ยอมรับคำเชิญเพื่อเชื่อมต่อ",
        },
        manage: {
          step: "3",
          title: "จัดการเส้นทางสุขภาพของคุณร่วมกัน",
          description:
            "เริ่มอัปโหลดเอกสาร ติดตามอาการ ส่งข้อความอย่างปลอดภัย และรับข้อมูลเชิงลึกที่เป็นประโยชน์ซึ่งขับเคลื่อนโดย AI",
        },
      },
    },
    testimonials: {
      heading: "เรื่องราวที่แท้จริงของความหวังและการเสริมพลัง",
      description: "รับฟังจากผู้ป่วยและครอบครัวที่ได้ค้นพบเส้นทางใหม่ไปข้างหน้ากับ Polaris",
      list: {
        sarah: {
          quote:
            "Polaris พบการทดลองทางคลินิกที่ฉันไม่มีทางค้นพบได้ด้วยตัวเอง AI ช่วยให้ฉันเข้าใจว่ามันจะช่วยสถานการณ์เฉพาะของฉันได้อย่างไร และครอบครัวของฉันก็อยู่ที่นั่นเพื่อสนับสนุนการตัดสินใจของฉัน มันทำให้เรามีความหวังมาก",
          author: "ซาราห์ เอ็ม",
          role: "ผู้ป่วย",
        },
        david: {
          quote:
            "การวิเคราะห์ของ AI ได้เปิดเผยแนวทางการรักษาใหม่ที่แพทย์ของแม่ฉันไม่ได้พิจารณา เรานำข้อมูลไปในการนัดหมายครั้งต่อไปของเธอ และมันนำไปสู่การเปลี่ยนแปลงในเชิงบวกในแผนการรักษาของเธอ",
          author: "เดวิด แอล",
          role: "ลูกชายและผู้สนับสนุน",
        },
        jennifer: {
          quote:
            "ทุกสัปดาห์ Polaris จะให้ข้อมูลการวิจัยล่าสุดที่เกี่ยวข้องกับอาการของพ่อฉัน เรารู้สึกมีพลังมากขึ้นเมื่อรู้ว่าเราไม่ได้พลาดทางเลือกที่อาจเปลี่ยนแปลงชีวิตได้ แดชบอร์ดช่วยให้ทั้งครอบครัวของเราอยู่ในหน้าเดียวกัน",
          author: "เจนนิเฟอร์ เค",
          role: "ลูกสาวและผู้ประสานงานการดูแล",
        },
      },
    },
    cta: {
      heading: "เริ่มต้นการเดินทางของคุณสู่ทางเลือกการรักษาที่ดีกว่าวันนี้",
      description:
        "เข้าร่วมชุมชนของผู้ป่วยที่ค้นพบความหวังใหม่ผ่านการวิจัยที่ขับเคลื่อนด้วย AI และการจับคู่การทดลองทางคลินิก ทั้งหมดนี้ในขณะที่รายล้อมไปด้วยความรักและการสนับสนุนจากครอบครัวและเพื่อน ๆ",
      primaryCta: "เริ่มต้นการเดินทางของคุณฟรี",
      secondaryCta: "ลงชื่อเข้าใช้บัญชีของคุณ",
      footnote: "เริ่มต้นฟรี • ไม่ต้องใช้บัตรเครดิต • คุณเป็นผู้ควบคุม",
    },
    footer: {
      description:
        "ช่วยให้คุณและคนที่คุณรักนำทางไปสู่สุขภาพที่ดีขึ้นด้วย AI ที่มีความเห็นอกเห็นใจและการสนับสนุนจากชุมชน",
      product: {
        title: "ผลิตภัณฑ์",
        links: {
          patients: "สำหรับผู้ป่วยและครอบครัว",
          support: "สำหรับทีมสนับสนุน",
          features: "คุณสมบัติ",
          pricing: "ราคา",
        },
      },
      company: {
        title: "บริษัท",
        links: {
          about: "เกี่ยวกับเรา",
          privacy: "นโยบายความเป็นส่วนตัว",
          terms: "ข้อกำหนดในการให้บริการ",
          security: "ความปลอดภัย",
        },
      },
      support: {
        title: "การสนับสนุน",
        links: {
          docs: "เอกสารประกอบ",
          help: "ศูนย์ช่วยเหลือ",
          contact: "ติดต่อเรา",
        },
      },
      legal:
        "© {year} {app}. สงวนลิขสิทธิ์. บริการนี้มีไว้สำหรับวัตถุประสงค์ในการให้ข้อมูลเท่านั้น และไม่ใช่สิ่งทดแทนคำแนะนำทางการแพทย์ การวินิจฉัย หรือการรักษาจากผู้เชี่ยวชาญ. ขอคำแนะนำจากแพทย์หรือผู้ให้บริการด้านสุขภาพที่มีคุณสมบัติเหมาะสมเสมอหากมีคำถามใดๆ เกี่ยวกับภาวะทางการแพทย์.",
    },
  },
  legal: {
    documents: legalDocuments.th,
  },
  auth: {
    common: {
      emailLabel: "อีเมล",
      passwordLabel: "รหัสผ่าน",
      nameLabel: "ชื่อเต็ม",
      newPasswordLabel: "รหัสผ่านใหม่",
      confirmPasswordLabel: "ยืนยันรหัสผ่านใหม่",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "ป้อนรหัสผ่านของคุณ",
      namePlaceholder: "ป้อนชื่อเต็มของคุณ",
      forgotPasswordLink: "ลืมรหัสผ่านของคุณ?",
      backToSignIn: "กลับไปที่หน้าลงชื่อเข้าใช้",
      orContinue: "หรือดำเนินการต่อด้วย",
      socialLoginWith: "ดำเนินการต่อด้วย {provider}",
      sessionExpired:
        "เพื่อความปลอดภัยของคุณ เซสชันของคุณหมดอายุแล้ว โปรดลงชื่อเข้าใช้อีกครั้งเพื่อดำเนินการต่อ",
    },
    signIn: {
      title: "ยินดีต้อนรับกลับ",
      description: "ลงชื่อเข้าใช้บัญชีของคุณเพื่อเดินทางต่อ",
      button: "ลงชื่อเข้าใช้",
      buttonLoading: "กำลังลงชื่อเข้าใช้...",
      noAccount: "ไม่มีบัญชี?",
      noAccountCta: "สร้างบัญชีตอนนี้",
    },
    signUp: {
      title: "สร้างบัญชีของคุณ",
      description:
        "เข้าร่วมชุมชนของเราเพื่อรับข้อมูลเชิงลึกและการสนับสนุนด้านสุขภาพส่วนบุคคล เริ่มต้นได้ฟรี",
      roleLegend: "วันนี้คุณเข้าร่วมกับเราในฐานะอะไร?",
      roleHelper:
        "ข้อมูลนี้ช่วยให้เราปรับเปลี่ยนประสบการณ์ของคุณให้เป็นส่วนตัว 'ทีมสนับสนุน' รวมถึงครอบครัว เพื่อน และทุกคนที่ช่วยดูแล",
      roles: {
        patient: {
          label: "ฉันเป็นผู้ป่วยหรือสมาชิกในครอบครัว",
          description: "ฉันกำลังเดินทางด้านสุขภาพเพื่อตัวเองหรือคนที่คุณรัก",
        },
        caregiver_support: {
          label: "ฉันเป็นสมาชิกของทีมสนับสนุน",
          description: "ฉันกำลังช่วยเหลือใครบางคนโดยการให้การดูแลและการสนับสนุน",
        },
      },
      button: "สร้างบัญชี",
      buttonLoading: "กำลังสร้างบัญชี...",
      terms: {
        template: "การดำเนินการต่อแสดงว่าคุณยอมรับ {terms} และ {privacy} ของเรา",
        agreement:
          "ฉันได้อ่านและยอมรับ {terms} และ {privacy} และรับทราบ {medicalDisclaimer}",
        termsLabel: "ข้อกำหนดในการให้บริการ",
        privacyLabel: "นโยบายความเป็นส่วนตัว",
        medicalDisclaimerLabel: "ข้อจำกัดความรับผิดทางการแพทย์",
      },
      hasAccount: "มีบัญชีอยู่แล้ว?",
      hasAccountCta: "ลงชื่อเข้าใช้ที่นี่",
    },
    forgotPassword: {
      title: "ลืมรหัสผ่านของคุณ?",
      description: "ไม่มีปัญหา ป้อนที่อยู่อีเมลของคุณด้านล่างแล้วเราจะส่งลิงก์เพื่อรีเซ็ตให้คุณ",
      placeholder: "ป้อนที่อยู่อีเมลของคุณ",
      button: "ส่งลิงก์รีเซ็ต",
      buttonLoading: "กำลังส่ง...",
    },
    resetPassword: {
      title: "ตั้งรหัสผ่านใหม่",
      description:
        "สร้างรหัสผ่านใหม่ที่คาดเดายากสำหรับบัญชีของคุณ ต้องมีความยาวอย่างน้อย 8 ตัวอักษร",
      button: "รีเซ็ตรหัสผ่าน",
      buttonLoading: "กำลังรีเซ็ต...",
    },
    completeProfile: {
      titleTemplate: "ยินดีต้อนรับ {name}! มาตั้งค่าโปรไฟล์ของคุณกัน",
      description:
        "รายละเอียดเพิ่มเติมเล็กน้อยจะช่วยให้เราปรับแต่งประสบการณ์ของคุณและเชื่อมต่อคุณกับแหล่งข้อมูลที่เหมาะสม",
      roleLegend: "บทบาทหลักของคุณคืออะไร?",
      roleHelper:
        "ข้อมูลนี้ช่วยให้เราเข้าใจว่าคุณจะใช้ Polaris อย่างไร คุณสามารถเปลี่ยนแปลงได้ตลอดเวลาในภายหลัง",
      button: "กรอกโปรไฟล์ให้สมบูรณ์",
      buttonLoading: "กำลังบันทึก...",
    },
  },
  notFound: {
    message: "อุ๊ย! เราไม่พบหน้านั้น",
    detail:
      "ดูเหมือนว่าหน้าที่คุณกำลังมองหาไม่มีอยู่หรืออาจถูกย้ายไปแล้ว ให้เราช่วยคุณกลับไปที่เส้นทางที่ถูกต้อง",
  },
  todos: {
    title: "งาน",
    addTask: "เพิ่มงาน",
    createTaskTitle: "สร้างงานใหม่",
    createTaskDescription: "เพิ่มงานใหม่พร้อมรายละเอียด ลำดับความสำคัญ และวันที่ครบกำหนด",
    noTasksFound: "ไม่พบงาน",
    noTasksFoundDetail: "ลองปรับตัวกรองของคุณหรือสร้างงานใหม่",
    filters: {
      allTasks: "งานทั้งหมด",
      overdue: "เลยกำหนด",
      dueToday: "ครบกำหนดวันนี้",
      thisWeek: "สัปดาห์นี้",
      completed: "เสร็จแล้ว",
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
      labWork: "งานทดลอง",
      other: "อื่นๆ",
    },
    form: {
      taskTitle: "ชื่องาน",
      taskTitlePlaceholder: "ป้อนคำอธิบายงาน",
      priority: "ลำดับความสำคัญ",
      selectPriority: "เลือกลำดับความสำคัญ",
      category: "หมวดหมู่",
      selectCategory: "เลือกหมวดหมู่",
      dueDate: "วันที่ครบกำหนด (ไม่บังคับ)",
      notes: "หมายเหตุ (ไม่บังคับ)",
      notesPlaceholder: "เพิ่มรายละเอียดหรือคำแนะนำเพิ่มเติม",
      addTask: "เพิ่มงาน",
      addingTask: "กำลังเพิ่ม...",
    },
    item: {
      overdueBy: "เลยกำหนดมาแล้ว",
      due: "ครบกำหนด",
    },
  },
  userNav: {
    homePage: "หน้าแรก",
    accountSettings: "การตั้งค่าบัญชี",
    adminPanel: "แผงผู้ดูแลระบบ",
    logout: "ออกจากระบบ",
    avatarAlt: "อวตารผู้ใช้",
  },
  admin: {
    nav: {
      dashboard: "แดชบอร์ด",
      users: "ผู้ใช้",
      patients: "ผู้ป่วย",
      systemSettings: "การตั้งค่าระบบ",
      roles: "บทบาท",
      permissions: "สิทธิ์",
      settings: "การตั้งค่า",
      cache: "จัดการแคช",
    },
    userMenu: {
      accountSettings: "การตั้งค่าบัญชี",
      logout: "ออกจากระบบ",
      avatarAlt: "อวตารผู้ใช้",
    },
    dashboard: {
      metaTitle: "แดชบอร์ด",
      breadcrumb: "แดชบอร์ด",
      greetingTemplate: "👋 สวัสดี {name}",
      description: "ติดตามการดำเนินงาน มาร์เก็ตเพลส แคมเปญ การส่งออก และการจ่ายเงิน",
      metrics: {
        totalCampaigns: {
          title: "จำนวนแคมเปญ",
          helper: "โปรแกรมมาร์เก็ตเพลสที่ติดตาม",
        },
        activeConsents: {
          title: "ความยินยอมที่ใช้งาน",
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
        description: "ตรวจสอบสถานะ สุขภาพของการยินยอม และเรียกจ่ายเงินต่อแคมเปญ",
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
        consentsActive: "ใช้งาน",
        consentsRevoked: "ถูกเพิกถอน",
        pendingExportsLabel: "การส่งออก",
        pendingRewardsLabel: "รางวัล",
        lastExportEmpty: "ยังไม่มีการส่งออก",
        statusSelectLabel: "เลือกสถานะแคมเปญ",
        queuePayouts: {
          idle: "เข้าคิวจ่ายเงิน",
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
          updated: "อัปเดต",
          export: "ส่งออก",
        },
        statusActive: "ใช้งาน",
        statusRevoked: "ถูกเพิกถอน",
        patientUnknown: "ไม่ทราบ",
        emailUnknown: "ไม่มีอีเมล",
        exportButtons: {
          idle: "ขอการส่งออก",
          pending: "กำลังขอ…",
        },
      },
      audit: {
        title: "กิจกรรมการตรวจสอบ",
        description: "เหตุการณ์มาร์เก็ตเพลสล่าสุด",
        realtime: "แบบเรียลไทม์",
        empty: "ยังไม่มีกิจกรรมการตรวจสอบ",
        actorSystem: "ระบบ",
        viewFullLog: "ดูบันทึกทั้งหมด",
      },
      exportJobs: {
        title: "งานส่งออก",
        description: "การส่งออกแคมเปญที่อยู่ในคิวหรือกำลังประมวลผล",
        empty: "ไม่พบงานส่งออก",
        requestedByTemplate: "ร้องขอโดย {name}",
        created: "สร้าง",
        completed: "เสร็จสิ้น",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "ชุดการจ่ายเงิน",
        description: "การส่งการจ่ายเงินล่าสุด",
        empty: "ยังไม่มีการสร้างชุดการจ่ายเงิน",
        batchLabelTemplate: "ชุด {id}",
        itemCountTemplate: "{count} รายการ",
        submitted: "ส่ง",
        notes: "หมายเหตุ",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "อัปเดตสถานะแคมเปญแล้ว",
        statusUpdateFailed: "ไม่สามารถอัปเดตสถานะ",
        payoutQueued: "เข้าคิวชุดการจ่ายเงินแล้ว",
        payoutQueueFailed: "ไม่สามารถเข้าคิวการจ่ายเงิน",
        exportRequested: "ส่งคำขอส่งออกแล้ว",
        exportRequestFailed: "ไม่สามารถขอการส่งออก",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "บทสนทนาผู้ช่วย AI (อ่านอย่างเดียว)",
      bannerDescription:
        "คุณกำลังดูประวัติบทสนทนาของผู้ป่วย ทีมสนับสนุนไม่สามารถส่งข้อความแทนผู้ป่วยได้",
      cardTitle: "ผู้ช่วย AI",
      cardDescription: "ดูบทสนทนาของผู้ป่วยกับผู้ช่วย AI",
      empty: "ผู้ป่วยยังไม่ได้เริ่มบทสนทนากับผู้ช่วย",
      sidebarTitle: "บทสนทนา",
      threadFallbackTitle: "บทสนทนาไม่มีชื่อ",
      startedTemplate: "เริ่ม {distance} ที่แล้ว",
      selectThread: "เลือกบทสนทนาเพื่อดูข้อความ",
      noMessages: "ยังไม่มีข้อความในบทสนทนานี้",
      readOnlyNote: "มุมมองอ่านอย่างเดียว ทีมสนับสนุนไม่สามารถส่งข้อความในเธรดนี้",
    },
    messages: {
      noThreadTitle: "เธรดข้อความ",
      noThreadDescription: "ยังไม่มีเธรดกับผู้ป่วยรายนี้ จะสร้างเมื่อคุณส่งข้อความแรก",
      conversationTitleTemplate: "บทสนทนากับ {name}",
      unreadBadgeTemplate: "{count} ยังไม่อ่าน",
      emptyState: "ยังไม่มีข้อความ เริ่มบทสนทนาที่ด้านล่าง",
      senderLabels: {
        patient: "ผู้ป่วย",
        you: "คุณ",
      },
      statusLabels: {
        read: "อ่านแล้ว",
        sent: "ส่งแล้ว",
      },
      selectThreadPrompt: "เลือกบทสนทนาเพื่อดูข้อความ",
      quickRepliesLabel: "ตอบด่วน:",
      quickRepliesPlaceholder: "เลือกแม่แบบ",
      textareaPlaceholder: "พิมพ์ข้อความของคุณ...",
      send: "ส่ง",
      sending: "กำลังส่ง...",
      cannedResponses: {
        followUp: {
          label: "ต้องติดตาม",
          content: "สวัสดี ดูเหมือนว่าต้องติดตามเพิ่มเติม ช่วยให้รายละเอียดเพิ่มได้ไหม?",
        },
        documentsReviewed: {
          label: "ตรวจเอกสารแล้ว",
          content: "ฉันตรวจเอกสารของคุณแล้ว ทุกอย่างเรียบร้อย หากมีคำถามบอกได้เลย",
        },
        appointmentReminder: {
          label: "แจ้งเตือนนัดหมาย",
          content: "นี่คือการแจ้งเตือนนัดหมายที่กำลังจะถึง โปรดยืนยันการเข้าร่วม",
        },
        thankYou: {
          label: "ขอบคุณ",
          content: "ขอบคุณที่แบ่งปันข้อมูล ฉันจะตรวจสอบและตอบกลับโดยเร็ว",
        },
      },
      formatRelativeFallbacks: {
        unknown: "ไม่ทราบ",
        recently: "เมื่อเร็ว ๆ นี้",
      },
      threadStartedTemplate: "เริ่ม {distance} ที่แล้ว",
      noConversationSelected: "เลือกบทสนทนาเพื่อดูข้อความ",
    },
  },
  dashboard: {
    title: "แดชบอร์ด",
    uploadDocument: "อัปโหลดเอกสาร",
    reviewTimeline: "ตรวจสอบไทม์ไลน์",
    inviteSupportTeam: "เชิญสมาชิกทีมสนับสนุน",
    getSecondOpinion: "ความเห็นที่สอง",
    greeting: "สวัสดี {preferredName}!",
    overview: {
      title: "แดชบอร์ดของคุณ",
      breadcrumb: "ภาพรวม",
      welcomeBack: "ยินดีต้อนรับกลับ",
      healthSummary: "นี่คือสรุปสุขภาพปัจจุบันของคุณ",
      pendingReviews: "งานที่จะมาถึง",
      document: "เอกสาร",
      documents: "เอกสาร",
      upcomingEvents: "กิจกรรมที่จะเกิดขึ้น",
      none: "ไม่มี",
      assistantStatus: "สถานะการวิเคราะห์แนวทาง",
      ready: "พร้อม",
      wakingUp: "กำลังปลุก",
      totalDocuments: "เอกสารทั้งหมด",
      timelineEventsTracked: "เหตุการณ์ในไทม์ไลน์ที่ติดตาม",
      biomarkersTracked: "ไบโอมาร์คเกอร์ที่ติดตาม",
      selfReportsThisWeek: "รายงานตนเองในสัปดาห์นี้",
      latestDocuments: "เอกสารล่าสุด",
      latestDocumentsDescription: "เอกสารที่คุณเพิ่มล่าสุดและสถานะของเอกสาร",
      buildYourHealthRecord: "สร้างบันทึกสุขภาพของคุณ",
      buildYourHealthRecordDescription:
        "เริ่มต้นด้วยการอัปโหลดบันทึกทางการแพทย์ฉบับแรกของคุณ Polaris จะจัดระเบียบและสร้างสรุปและรายการไทม์ไลน์ให้คุณโดยอัตโนมัติ",
      uploadDocumentAction: "อัปโหลดเอกสาร",
      autoExtractTip:
        "Polaris จะดึงข้อมูลการวินิจฉัย ยา และไบโอมาร์คเกอร์โดยอัตโนมัติเพื่อให้ปรากฏทั่วทั้งฮับภายในไม่กี่วินาที",
      untitledDocument: "เอกสารไม่มีชื่อ",
      uploaded: "อัปโหลดแล้ว",
      recentTimelineEvents: "เหตุการณ์ล่าสุดในไทม์ไลน์",
      recentTimelineEventsDescription:
        "เหตุการณ์สำคัญและกิจกรรมจากเส้นทางสุขภาพของคุณ",
      timelineStartsHere: "ไทม์ไลน์สุขภาพของคุณเริ่มต้นที่นี่",
      timelineStartsHereDescription:
        "เมื่อคุณเพิ่มเอกสาร เหตุการณ์สำคัญจะปรากฏขึ้นโดยอัตโนมัติ คุณยังสามารถเพิ่มกิจกรรมของคุณเองได้ เช่น การนัดหมายหรือการรักษา",
      openTimeline: "เปิดไทม์ไลน์",
      visitBrief: "ต้องการสรุปการเยี่ยมชมหรือไม่?",
      visitBriefDescription:
        "เริ่มรายการไทม์ไลน์เพื่อสร้างสรุปที่พิมพ์ได้สำหรับการนัดหมายครั้งต่อไปของคุณ",
      createTimelineEntry: "สร้างรายการไทม์ไลน์",
      biomarkerHighlights: "ไฮไลท์ไบโอมาร์คเกอร์",
      biomarkerHighlightsDescription:
        "ผลการตรวจทางห้องปฏิบัติการล่าสุดและข้อมูลเชิงลึกที่ขับเคลื่อนด้วย AI",
      trackedBiomarker: "ไบโอมาร์คเกอร์ที่ติดตาม",
      trackedBiomarkers: "ไบโอมาร์คเกอร์ที่ติดตาม",
      flaggedValue: "ค่าที่ถูกตั้งค่าสถานะ",
      flaggedValues: "ค่าที่ถูกตั้งค่าสถานะ",
      trackFirstBiomarker: "ติดตามไบโอมาร์คเกอร์แรกของคุณ",
      trackFirstBiomarkerDescription:
        "บันทึกผลการตรวจทางห้องปฏิบัติการล่าสุดเพื่อติดตามแนวโน้มและรับการแจ้งเตือนที่ขับเคลื่อนด้วย AI เกี่ยวกับการเปลี่ยนแปลงที่สำคัญ",
      logBiomarker: "บันทึกไบโอมาร์คเกอร์",
      baselineLabsTip:
        "นำผลการตรวจทางห้องปฏิบัติการพื้นฐานจาก 90 วันที่ผ่านมา—Polaris จะเน้นค่าที่อยู่นอกช่วงทันที",
      observed: "สังเกต",
      range: "ช่วง",
      selfReportedNotes: "บันทึกที่รายงานด้วยตนเอง",
      selfReportedNotesDescription: "รายการอาการและบันทึกล่าสุดของคุณ",
      entryLogged: "รายการที่บันทึก",
      entriesLogged: "รายการที่บันทึก",
      categoryTracked: "หมวดหมู่ที่ติดตาม",
      categoriesTracked: "หมวดหมู่ที่ติดตาม",
      highSeverityNote: "บันทึกความรุนแรงสูง",
      highSeverityNotes: "บันทึกความรุนแรงสูง",
      captureHowYouFeel: "บันทึกความรู้สึกของคุณ",
      captureHowYouFeelDescription:
        "บันทึกสั้นๆ ประจำวันช่วยให้ทีมดูแลของคุณเห็นว่าอะไรได้ผล เริ่มจากอาการ อารมณ์ หรือผลของยา",
      addSelfReport: "เพิ่มรายงานตนเอง",
      sharingPatternTip:
        "กำลังแบ่งปันรูปแบบกับทีมสนับสนุนของคุณหรือไม่? แท็กบันทึกของคุณเพื่อให้พวกเขาได้รับการอัปเดตในบทสรุปของพวกเขา",
      symptom: "อาการ:",
      unableToLoadDashboard: "ไม่สามารถโหลดแดชบอร์ดได้",
      unableToLoadDashboardDescription: "โปรดรีเฟรชหน้าหรือลองอีกครั้งในอีกสักครู่",
      workflowIllustrations: {
        title: "เส้นทางของคุณกับ Polaris",
        description:
          "แปลงเวชระเบียนดิบให้เป็นไทม์ไลน์ที่มีโครงสร้าง แดชบอร์ดไบโอมาร์คเกอร์ และคำแนะนำทางคลินิกที่ชัดเจนภายใน 3 ขั้นตอน",
        cta: "เริ่มต้น",
        steps: {
          uploadRecords: {
            title: "อัปโหลดเวชระเบียน",
            description:
              "ลากภาพวินิจฉัย โน้ต และรายงานแล็บมาวาง Polaris จะจัดระเบียบทุกหน้าและดึงไบโอมาร์คเกอร์ ยา และบริบทการเข้าพบออกมาโดยอัตโนมัติ",
            badge: "เอกสาร",
          },
          seeTimeline: {
            title: "ดูไทม์ไลน์ของคุณ",
            description:
              "ทุกเอกสารถูกส่งเข้าไทม์ไลน์ของ Polaris เน้นเหตุการณ์สำคัญและไบโอมาร์คเกอร์ เพื่อให้ติดตามแนวโน้มได้โดยไม่ต้องใช้สเปรดชีต",
            badge: "ไทม์ไลน์",
          },
          reviewGuidelines: {
            title: "ทบทวนแนวทาง",
            description:
              "แนวทางสไตล์ NCCN/ESMO ที่ครอบคลุมจะสรุปสิ่งที่เกี่ยวข้องกับคุณ ไฮไลต์การตรวจที่ยังขาด และเตรียมคุณสำหรับการสนทนาที่มีข้อมูล",
            badge: "แนวทาง",
          },
        },
        advanced: {
          title: "เครื่องมือขั้นสูง",
          badge: "ฟีเจอร์ Pro",
          description: "โคไพลอตสำหรับงานวิจัยเชิงลึกและการวางแผนการดูแล",
          tools: {
            secondOpinion: {
              title: "สรุปสำหรับขอความเห็นที่สอง",
              description:
                "จัดแพ็กเวชระเบียน Polaris ของคุณเป็นสรุปพร้อมใช้ที่ไฮไลต์ไบโอมาร์คเกอร์หลัก คำถาม และการติดตามผลที่แนะนำ",
              tag: "ทบทวนการดูแล",
              highlights: ["สรุปการเข้าพบ", "คำถามถึงผู้เชี่ยวชาญ"],
            },
            deepSearch: {
              title: "Workspace Deep Search",
              description:
                "ตั้งคำถามซับซ้อนกับเอกสาร งานวิจัยล่าสุด และชุดข้อมูลอ้างอิง—Polaris จะอ้างอิงทุกคำตอบที่ให้",
              tag: "วิจัย",
              highlights: ["คำตอบข้ามเอกสาร", "ข้อมูลเชิงลึกที่บันทึกไว้"],
            },
            trialMatching: {
              title: "การจับคู่การทดลอง",
              description:
                "สแกนทันทีการทดลองในเวชศาสตร์แม่นยำที่ตรงกับไบโอมาร์คเกอร์ การวินิจฉัย พื้นที่ และลำดับการรักษาของคุณ",
              tag: "ตัวเลือกใหม่",
              highlights: ["ตัวกรองคุณสมบัติ", "ติดตามผลคลิกเดียว"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "แดชบอร์ดทีมสนับสนุน",
      breadcrumb: "ภาพรวม",
      welcomeBack: "ยินดีต้อนรับกลับ, {name}!",
      supportingPatient: "คุณกำลังสนับสนุนผู้ป่วย {count} คน",
      supportingPatients: "คุณกำลังสนับสนุนผู้ป่วย {count} คน",
      description:
        "นี่คือพื้นที่ของคุณในการจัดการคำเชิญ ตรวจสอบการอัปเดต และสื่อสารอย่างปลอดภัย",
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
    },
    documents: {
      title: "ศูนย์เอกสาร",
      breadcrumb: "เอกสาร",
      pageTitle: "ศูนย์เอกสารของคุณ",
      pageDescription:
        "นี่คือพื้นที่ส่วนกลางสำหรับบันทึกสุขภาพทั้งหมดของคุณ ติดตามสถานะและดูข้อมูลเชิงลึกที่ขับเคลื่อนด้วย AI เมื่อมีการสร้างขึ้น",
      upload: {
        dragDrop: "ลากและวางเอกสารที่นี่ หรือ ",
        browse: "เลือกไฟล์",
        acceptsTemplate: "รองรับ PDF, JPEG, PNG · ขนาดไม่เกิน {size}MB ต่อไฟล์",
        features: {
          triage: {
            title: "คัดแยกอย่างชาญฉลาด",
            description:
              "เอกสารจะถูกส่งเข้าคิวสำหรับการประมวลผลด้วย AI ทันทีหลังการอัปโหลด",
          },
          storage: {
            title: "การจัดเก็บที่ปลอดภัย",
            description:
              "ไฟล์ถูกเข้ารหัสขณะจัดเก็บ และจะไม่ออกนอกภูมิภาค Cloudflare ของคุณ",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} ไม่ใช่ประเภทไฟล์ที่รองรับ",
          tooLargeTemplate: "{file} มีขนาดเกิน {size}MB",
          successTemplate: "อัปโหลด {file} สำเร็จแล้ว",
          unexpectedResponse: "เซิร์ฟเวอร์ตอบกลับไม่ตรงตามที่คาดไว้",
          uploadFailed: "อัปโหลดไม่สำเร็จ โปรดลองอีกครั้ง",
          unreachable: "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้",
        },
      },
      detail: {
        metaTitle: "เอกสาร",
        metaTitleDocument: "เอกสาร",
        breadcrumb: "เอกสาร",
        breadcrumbDocument: "รายละเอียดเอกสาร",
        backToDocuments: "กลับไปที่เอกสาร",
        document: "เอกสาร",
        documentDetail: "รายละเอียดเอกสาร",
        uploaded: "อัปโหลดแล้ว",
        source: "แหล่งที่มา",
        assistantQuickTake: "สรุปโดยผู้ช่วย",
        notSummarized: "เอกสารนี้ยังไม่ได้สรุป ลองนำเข้าอีกครั้งเพื่อสร้างมุมมองแบบเล่าเรื่อง",
        tokensProcessed: "ประมวลผลแล้ว {count} โทเค็น",
        highlightedFindings: "ผลการค้นพบที่ไฮไลต์",
        fullText: "ข้อความเต็ม",
        clinicalNotes: "บันทึกทางคลินิก",
        original: "ต้นฉบับ",
        inlineViewer: "โปรแกรมดูในหน้า",
        structuredTextNotAvailable:
          "ยังไม่มีข้อความที่มีโครงสร้างสำหรับเอกสารนี้ ลองนำเข้าอีกครั้งหลังจาก OCR เสร็จสิ้น",
        reviewTab: "ตรวจทาน",
        reviewInstructions:
          "แก้ไขสรุป Markdown ด้านล่าง การเปลี่ยนแปลงจะเข้ามาแทนที่ผลลัพธ์ของ Gemini ที่แสดงในแท็บข้อความเต็ม",
        reviewPlaceholder: "เพิ่ม Markdown ที่จัดรูปแบบเรียบร้อยเพื่อให้ผู้ป่วยและผู้ช่วยอ่าน",
        markAsReviewed: "ทำเครื่องหมายว่ารีวิวแล้ว",
        reviewOptionalLabel: "ขั้นตอนทางเลือก",
        notReviewedYet: "ยังไม่ได้รีวิว",
        reviewStatusNotReviewed: "ยังไม่รีวิว",
        reviewedByCareTeam: "ทีมดูแลได้รีวิวแล้ว",
        reprocessWithGemini: "ประมวลผลใหม่ด้วย Gemini",
        reprocessing: "กำลังประมวลผลใหม่…",
        extractionDetails: "รายละเอียดการดึงข้อมูล",
        extractionModelLabel: "โมเดล",
        extractionLatencyLabel: "เวลาแฝง",
        extractionFileSizeLabel: "ขนาดไฟล์",
        extractionStrategyLabel: "กลยุทธ์",
        extractionReviewedLabel: "สถานะการรีวิว",
        manualReviewLabel: "รีวิวด้วยตนเอง",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "ภาพ Gemini",
        downloadOriginal: "ดาวน์โหลดต้นฉบับ",
        addNotePlaceholder: "เพิ่มบันทึกหรือข้อสังเกต...",
        contextOptional: "บริบท (ไม่บังคับ)",
        useSelectedText: "ใช้ข้อความที่เลือก",
        pasteExcerptPlaceholder:
          "วางข้อความที่ตัดตอนมาที่เกี่ยวข้องหรือให้ Polaris จับภาพไฮไลต์",
        maxCharacters: "สูงสุด 500 ตัวอักษร การเลือกจะถูกบันทึกพร้อมกับบันทึกของคุณ",
        saving: "กำลังบันทึก...",
        saveNote: "บันทึกโน้ต",
        notesAndHighlights: "บันทึกและไฮไลต์",
        noAnnotations:
          "ยังไม่มีคำอธิบายประกอบ บันทึกประเด็นสำคัญหรือคำถามเพื่อหารือกับทีมดูแลของคุณ",
        added: "เพิ่มแล้ว",
        documentMetadata: "ข้อมูลเมตาของเอกสาร",
        operationalDetails: "รายละเอียดการดำเนินงานและการติดตาม",
        priority: "ลำดับความสำคัญ",
        version: "v{version}",
        uploadedLabel: "อัปโหลดแล้ว",
        checksum: "Checksum",
        lastUpdate: "อัปเดตล่าสุด",
        archived: "เก็บถาวรแล้ว",
        downloadOriginalButton: "ดาวน์โหลดต้นฉบับ",
        openInNewTab: "เปิดในแท็บใหม่",
        documentDetails: "รายละเอียดเอกสาร",
        titleLabel: "หัวข้อ",
        titlePlaceholder: "เช่น รายงาน MRI",
        documentTypeLabel: "ประเภทเอกสาร",
        documentTypePlaceholder: "ผลตรวจทางห้องปฏิบัติการ, การถ่ายภาพ, การส่งต่อ...",
        saveChanges: "บันทึกการเปลี่ยนแปลง",
        retryIngestion: "ลองนำเข้าอีกครั้ง",
        jobStatus: {
          completed: "เสร็จสมบูรณ์",
          failed: "ล้มเหลว",
          canceled: "ยกเลิกแล้ว",
          needsManualReview: "ต้องการการตรวจสอบด้วยตนเอง",
          queued: "อยู่ในคิว",
          processing: "กำลังประมวลผล...",
          contentIngestion: "กำลังนำเข้าเนื้อหา...",
          geminiExtraction: "กำลังสกัด Gemini...",
          structuredExtraction: "กำลังสกัดแบบมีโครงสร้าง...",
          entityPersistence: "กำลังจัดเก็บเอนทิตี...",
        },
        requeuing: "กำลังจัดคิวใหม่...",
        retryIngestionDescription:
          "ส่งเอกสารนี้อีกครั้งไปยังคิวการนำเข้า ใช้ในกรณีที่ติดขัดในการประมวลผลหรือล้มเหลวเมื่อเร็วๆ นี้",
        returnToStandardPriority: "กลับสู่ลำดับความสำคัญมาตรฐาน",
        escalateToHighPriority: "ยกระดับเป็นลำดับความสำคัญสูง",
        standardPriorityDescription:
          "ลำดับความสำคัญมาตรฐานจะส่งเอกสารผ่านคิวแบตช์ปกติ",
        highPriorityDescription: "ลำดับความสำคัญสูงจะย้ายเอกสารไปยังคิวเร่งด่วน",
        updating: "กำลังอัปเดต...",
        dangerZone: "โซนอันตราย",
        dangerZoneDescription: "การลบจะลบเอกสารนี้และข้อมูลเชิงลึกที่เกี่ยวข้อง",
        deleteDocument: "ลบเอกสาร",
        deleteDocumentTitle: "ลบเอกสารนี้หรือไม่",
        deleteDocumentDescription:
          "การกระทำนี้ไม่สามารถยกเลิกได้ ไฟล์ต้นฉบับ คำอธิบายประกอบ และข้อมูลเชิงลึกของ AI จะถูกลบออก",
        cancel: "ยกเลิก",
        delete: "ลบ",
        deleting: "กำลังลบ...",
        aiInsight: "ข้อมูลเชิงลึกของ AI",
        summariesGenerated: "สรุปที่สร้างจากเนื้อหาเอกสารที่สมบูรณ์",
        notProcessed: "เอกสารนี้ยังไม่ได้รับการประมวลผลโดยผู้ช่วย",
        tokensProcessedLabel: "โทเค็นที่ประมวลผล: {count}",
        processingHistory: "ประวัติการประมวลผล",
        queueAttempts: "ความพยายามในคิว การลองใหม่ และข้อมูลข้อผิดพลาด",
        noJobs: "ยังไม่มีการบันทึกงานสำหรับเอกสารนี้",
        queued: "อยู่ในคิว",
        status: "สถานะ",
        attempts: "ความพยายาม",
        completed: "เสร็จสมบูรณ์",
        error: "ข้อผิดพลาด",
        extractedEntities: "เอนทิตีที่แยกออกมา",
        structuredValues: "ค่าที่มีโครงสร้างที่บันทึกระหว่างการวิเคราะห์",
        noEntities: "ไม่มีการแยกเอนทิตีที่มีโครงสร้าง",
        type: "ประเภท",
        value: "ค่า",
        confidence: "ความเชื่อมั่น",
        revisionHistory: "ประวัติการแก้ไข",
        loggedActions: "การดำเนินการที่บันทึกและเหตุการณ์เวอร์ชันสำหรับเอกสารนี้",
        exportAudit: "ส่งออกการตรวจสอบ (CSV)",
        noRevisions: "ยังไม่มีการบันทึกเหตุการณ์การแก้ไข",
      },
      list: {
        error: {
          title: "เกิดปัญหาในการโหลดเอกสารของคุณ",
          retryLabel: "ลองอีกครั้ง",
        },
        filters: {
          all: "ทั้งหมด",
          pending: "รอดำเนินการ",
          processing: "กำลังประมวลผล",
          manual_review: "การตรวจสอบด้วยตนเอง",
          ready: "พร้อมใช้งาน",
          failed: "ไม่สำเร็จ",
          archived: "เก็บถาวร",
        },
        table: {
          document: "เอกสาร",
          status: "สถานะ",
          priority: "ลำดับความสำคัญ",
          uploaded: "วันที่อัปโหลด",
          queueStatus: "สถานะคิว",
          summary: "สรุป",
          aiStatus: "สถานะ AI",
          queueStatusNoJobs: "ไม่มีงานที่รอดำเนินการ",
          queueStatusWaitingTemplate: "รอการวิเคราะห์ตั้งแต่ {time}",
          queueStatusNotAvailable: "ไม่มีข้อมูล",
          summaryAwaiting: "กำลังรอสรุปจาก AI",
          aiInsight: "ข้อมูลเชิงลึกจาก AI",
          documentUntitled: "เอกสารไม่มีชื่อ",
          documentUnknownType: "ประเภทไม่ทราบ",
          mobileViewDetails: "ดูรายละเอียด",
          mobileDownload: "ดาวน์โหลด",
          mobileShowingTemplate: "แสดง {count} เอกสาร",
        },
        empty: {
          message: "ไม่มีเอกสารที่ตรงกับตัวกรองปัจจุบัน ลองเลือกสถานะอื่น",
        },
        rowActions: {
          ariaLabel: "เปิดเมนูการจัดการเอกสาร",
          viewDetails: "ดูรายละเอียด",
          downloadOriginal: "ดาวน์โหลดต้นฉบับ",
          delete: "ลบ",
          confirmTitle: "ลบเอกสารนี้หรือไม่",
          confirmDescription:
            "การดำเนินการนี้จะลบเอกสารและข้อมูลที่เกี่ยวข้องทั้งหมด รวมถึงเหตุการณ์ในไทม์ไลน์ ไบโอมาร์คเกอร์ ข้อมูลเชิงลึกจาก AI หมายเหตุ และสรุปที่บันทึกไว้ การกระทำนี้ไม่สามารถย้อนกลับได้",
          confirmCancel: "ยกเลิก",
          confirmDelete: "ลบ",
          confirmDeleting: "กำลังลบ…",
          toastDeleted: "ลบเอกสารแล้ว",
        },
      },
    },
    assistant: {
      breadcrumb: "ผู้ช่วย",
      heroTitle: "พื้นที่ทำงานผู้ช่วย AI",
      heroDescription:
        "สานต่อการสนทนา ใช้คำถามด่วน และรับคำตอบจาก AI แบบเรียลไทม์ที่คำนึงถึงบริบทสุขภาพของคุณ.",
      sidebar: {
        title: "การสนทนา",
        description: "กลับไปยังการสนทนาที่เคยพูดคุย หรือเริ่มการสนทนาใหม่ได้ทุกเมื่อ.",
        newChatAria: "เริ่มแชตใหม่",
        empty: "ยังไม่มีการสนทนา เริ่มแชตใหม่เพื่อเริ่มต้นการเดินทางกับผู้ช่วย AI ของคุณ.",
      },
      header: {
        newConversation: "การสนทนาใหม่",
        updatedAgo: "อัปเดตเมื่อ {distance}",
        readyFirstMessage: "พร้อมสำหรับข้อความแรกของคุณแล้ว",
        messagesCount: "{count} ข้อความ",
      },
      input: {
        placeholder: "ลองขอให้ผู้ช่วยช่วยสรุป วางแผนขั้นตอนถัดไป หรือช่วยติดตามสิ่งที่คุณกังวล…",
      },
      toasts: {
        sendFailed: "ไม่สามารถส่งข้อความได้ โปรดลองอีกครั้ง",
        selectConversation: "โปรดเลือกการสนทนาก่อนส่งข้อความ",
        waitStreaming: "โปรดรอให้ผู้ช่วยตอบกลับข้อความปัจจุบันให้เสร็จก่อน",
      },
      stats: {
        online: "ออนไลน์และพร้อมช่วยเหลือ",
        idle: "รอการใช้งาน",
        prompts: "คำถาม",
        responses: "คำตอบ",
        thisWeek: "สัปดาห์นี้",
        flagged: "มีการแจ้งเตือน",
        biomarkers: "ตัวชี้วัดทางชีวภาพ",
        latestDoc: "เอกสารล่าสุด:",
        untitled: "ไม่มีชื่อ",
        nextEvent: "นัดถัดไป:",
        onDate: "วันที่",
      },
      empty: {
        title: "เริ่มต้นการสนทนาของคุณ",
        description:
          "ถามเกี่ยวกับเอกสารสุขภาพของคุณ เตรียมตัวสำหรับการนัดหมายครั้งต่อไป หรือขอให้ช่วยสรุปข้อมูลเพื่อแบ่งปันกับทีมสนับสนุน ผู้ช่วย AI จะอยู่เคียงข้างคุณในทุกขั้นตอน.",
        features: {
          documentAnalysis: "วิเคราะห์เอกสาร",
          visitPreparation: "เตรียมตัวก่อนพบแพทย์",
          healthSummaries: "สรุปภาพรวมสุขภาพ",
          biomarkerInsights: "ข้อมูลเชิงลึกจากตัวชี้วัดทางชีวภาพ",
        },
      },
    },
    messages: {
      breadcrumb: "ข้อความ",
      pageTitle: "ข้อความที่ปลอดภัย",
      pageDescriptionPatient: "สื่อสารกับทีมสนับสนุนของคุณอย่างปลอดภัย",
      pageDescriptionCaregiver: "สื่อสารกับผู้ป่วยของคุณอย่างปลอดภัย",
      threadsTitle: "การสนทนา",
      emptyThreads: {
        title: "ยังไม่มีการสนทนา",
        descriptionPatient: "เริ่มต้นโดยเชิญสมาชิกทีมสนับสนุนให้เข้าร่วมวงการดูแลของคุณ.",
        descriptionCaregiver: "รอให้ผู้ป่วยเชิญคุณเข้าร่วมทีมสนับสนุนของพวกเขา.",
      },
      selectThread: {
        title: "เลือกการสนทนา",
        description: "เลือกการสนทนาจากรายการเพื่อดูข้อความ.",
      },
      threadItem: {
        noMessages: "ยังไม่มีข้อความ",
      },
      input: {
        label: "พิมพ์ข้อความของคุณ",
        placeholder: "พิมพ์ข้อความ... (Cmd/Ctrl + Enter เพื่อส่ง)",
        shortcutHint: "กด Cmd/Ctrl + Enter เพื่อส่ง",
        sendAria: "ส่งข้อความ",
      },
      toasts: {
        sent: "ส่งข้อความแล้ว",
        sentLive: "ส่งข้อความสำเร็จ",
        sendFailed: "ไม่สามารถส่งข้อความได้",
      },
    },
    caregivers: {
      breadcrumb: "ทีมสนับสนุน",
      pageTitle: "ทีมสนับสนุนของฉัน",
      pageDescriptionTemplate:
        "{name} คุณสามารถเชิญสมาชิกครอบครัวหรือเพื่อนให้เข้าถึงข้อมูลสุขภาพของคุณได้อย่างปลอดภัย คุณควบคุมได้ว่าใครเห็นข้อมูลใด และสามารถยกเลิกการเข้าถึงได้ทุกเมื่อ.",
      invite: {
        title: "เชิญสมาชิกทีมสนับสนุน",
        description: "ส่งคำเชิญทางอีเมล ผู้รับจะต้องสร้างบัญชีหรือลงชื่อเข้าใช้เพื่อยืนยัน.",
        form: {
          emailLabel: "อีเมล",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "ความสัมพันธ์ (ไม่บังคับ)",
          relationshipPlaceholder: "แม่ คู่ชีวิต เพื่อน…",
          sendButton: "ส่งคำเชิญ",
        },
      },
      empty: {
        title: "ยังไม่มีสมาชิกทีมสนับสนุน",
        description: "เชิญคนที่คุณไว้ใจให้ช่วยติดตามและแบ่งปันข้อมูลสุขภาพของคุณอย่างปลอดภัย.",
      },
      active: {
        title: "ทีมสนับสนุนที่ใช้งานอยู่ ({count})",
        description: "สมาชิกเหล่านี้ยอมรับคำเชิญแล้วและสามารถเข้าถึงข้อมูลของคุณได้.",
      },
      pending: {
        title: "คำเชิญที่รอการตอบรับ ({count})",
        description: "กำลังรอให้สมาชิกทีมสนับสนุนตอบรับคำเชิญ.",
      },
      revoked: {
        title: "การเข้าถึงที่ถูกยกเลิก ({count})",
        description: "สมาชิกเหล่านี้ไม่มีสิทธิ์เข้าถึงข้อมูลของคุณอีกต่อไป.",
      },
      card: {
        access: {
          canEditTitle: "อนุญาตให้แก้ไขข้อมูล",
          canEditDescription: "สมาชิกคนนี้สามารถเพิ่มหรือแก้ไขข้อมูลของคุณได้.",
          viewOnlyTitle: "ดูได้อย่างเดียว",
          viewOnlyDescription: "สมาชิกคนนี้ดูการอัปเดตได้ แต่ไม่สามารถแก้ไขได้.",
          editToggleLabel: "สิทธิ์ในการแก้ไข",
          editToggleAriaEnable: "เปิดสิทธิ์แก้ไขสำหรับ {name}",
          editToggleAriaDisable: "ปิดสิทธิ์แก้ไขสำหรับ {name}",
        },
        meta: {
          invited: "เชิญเมื่อ {time}",
          accepted: "ยอมรับเมื่อ {time}",
          revoked: "ยกเลิกการเข้าถึงเมื่อ {time}",
        },
        revokeButton: "ยกเลิกการเข้าถึง",
        sendingInvitation: "กำลังส่งคำเชิญ...",
        pending: "รอดำเนินการ",
        status: {
          pending: "รอดำเนินการ",
          accepted: "ยอมรับแล้ว",
          revoked: "ถูกยกเลิก",
        },
      },
      toasts: {
        inviteSent: "ส่งคำเชิญแล้ว",
        accessRevoked: "ยกเลิกการเข้าถึงแล้ว",
        permissionsUpdated: "อัปเดตสิทธิ์ของทีมสนับสนุนแล้ว",
      },
    },
    patients: {
      breadcrumb: "ผู้ป่วยของฉัน",
      pageTitle: "ผู้ป่วยของฉัน",
      pageDescriptionTemplate:
        "{name} คุณมีสิทธิ์เข้าถึงข้อมูลสุขภาพของผู้ป่วยที่เชิญคุณอย่างปลอดภัย คุณสามารถดูประวัติสุขภาพและสื่อสารผ่านข้อความที่ปลอดภัยได้.",
      empty: {
        title: "ยังไม่มีผู้ป่วย",
        description:
          "รอให้ผู้ป่วยเชิญคุณเข้าร่วมทีมสนับสนุน เมื่อคุณยอมรับแล้ว รายชื่อจะปรากฏที่นี่.",
      },
      active: {
        title: "ผู้ป่วยที่กำลังดูแล ({count})",
        description: "คุณมีสิทธิ์เข้าถึงข้อมูลสุขภาพและข้อความของผู้ป่วยเหล่านี้.",
      },
      pending: {
        title: "คำเชิญที่รอการตอบรับ ({count})",
        description: "ผู้ป่วยเหล่านี้เชิญคุณแล้ว แต่คุณยังไม่ได้ยอมรับ.",
      },
      card: {
        relationshipPrefix: "ความสัมพันธ์: {relationship}",
        status: {
          pending: "รอดำเนินการ",
          accepted: "ยอมรับแล้ว",
          revoked: "ถูกยกเลิก",
        },
        meta: { invited: "เชิญเมื่อ {time}", accepted: "ยอมรับเมื่อ {time}" },
        actions: {
          message: "ส่งข้อความ",
          acceptInvitation: "ยอมรับคำเชิญ",
        },
        pending: "รอดำเนินการ",
      },
    },
    timeline: {
      breadcrumb: "ไทม์ไลน์",
      pageTitle: "ไทม์ไลน์สุขภาพของคุณ",
      pageDescription:
        "เอกสารทุกฉบับที่ถูกประมวลผลจะกลายเป็นเหตุการณ์สำคัญพร้อมวันที่โดยอัตโนมัติ คุณสามารถกรอง ส่งออก หรือเพิ่มเหตุการณ์ของคุณเองได้เมื่ออยากบันทึกรายละเอียดเพิ่มเติม.",
      dateRange: {
        all: "ตลอดช่วงเวลา",
        last3m: "3 เดือนที่ผ่านมา",
        last6m: "6 เดือนที่ผ่านมา",
        last1y: "1 ปีที่ผ่านมา",
      },
      dateAgo: {
        today: "วันนี้",
        daysAgoTemplate: "{count} วันที่แล้ว",
      },
      moreEventsTemplate: "+{count} เหตุการณ์เพิ่มเติม",
      eventTypes: {
        milestone: "เหตุการณ์สำคัญ",
        document: "เอกสาร",
        biomarker: "ตัวชี้วัดทางชีวภาพ",
        appointment: "นัดหมาย",
        treatment: "การรักษา",
        alert: "การแจ้งเตือน",
        medication: "ยา",
        diagnosis: "การวินิจฉัย",
        test: "การตรวจ",
        scan: "การสแกน",
        consultation: "การปรึกษา",
        surgery: "การผ่าตัด",
      },
      status: {
        completed: "เสร็จสิ้น",
        pending: "รอดำเนินการ",
        cancelled: "ยกเลิก",
        upcoming: "กำลังมาถึง",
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
      views: { enhanced: "มุมมองแบบละเอียด", classic: "มุมมองแบบดั้งเดิม" },
      showingCount: "กำลังแสดง {filtered} จากทั้งหมด {total} เหตุการณ์.",
      actions: { print: "พิมพ์ไทม์ไลน์", exportCsv: "ส่งออกเป็น CSV" },
      empty:
        "ไม่พบเหตุการณ์ที่ตรงกับตัวกรองนี้ Polaris จะเพิ่มเหตุการณ์ใหม่ให้โดยอัตโนมัติเมื่อมีเอกสารถูกประมวลผล.",
      group: { unscheduled: "ยังไม่ได้นัดหมาย" },
      event: { sourceLinked: "แหล่งที่มา: เอกสารที่เชื่อมโยง" },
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
    },
    selfReports: {
      breadcrumb: "บันทึกด้วยตนเอง",
      pageTitle: "บันทึกอาการด้วยตนเอง",
      pageDescription:
        "อาการในแต่ละวัน การอัปเดตความเป็นอยู่ และบันทึกที่คุณเขียนด้วยตนเอง.",
      filter: {
        label: "กรองบันทึกด้วยตนเอง",
        placeholder: "กรองตามหมวดหมู่",
        all: "ทุกหมวดหมู่",
      },
      empty:
        "ยังไม่มีบันทึกสำหรับตัวกรองนี้ เพิ่มบันทึกใหม่เพื่อให้ผู้ช่วยติดตามอาการของคุณได้ต่อเนื่อง.",
      list: {
        symptom: "อาการ: {value}",
        severity: "ความรุนแรง: {value}",
      },
      dialog: {
        trigger: "เพิ่มบันทึก",
        title: "เพิ่มบันทึกด้วยตนเอง",
        description:
          "บันทึกการเปลี่ยนแปลงสั้น ๆ เพื่อให้ผู้ช่วยและทีมดูแลของคุณมองเห็นแนวโน้มระหว่างการนัดหมาย.",
        form: {
          categoryLabel: "หมวดหมู่",
          categoryPlaceholder: "เช่น อาการ อารมณ์",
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
          symptomLabel: "อาการ (ไม่บังคับ)",
          symptomPlaceholder: "มีอะไรเปลี่ยนไปบ้าง?",
          severityLabel: "ความรุนแรง",
          severityPlaceholder: "เลือกระดับความรุนแรง",
          notesLabel: "บันทึกเพิ่มเติม",
          notesPlaceholder:
            "เล่าให้ฟังว่าคุณสังเกตเห็นอะไร รู้สึกอย่างไร หรือมีอะไรที่อยากให้ทีมดูแลรู้.",
          saveButton: "บันทึก",
          saving: "กำลังบันทึก...",
          cancel: "ยกเลิก",
        },
      },
      toasts: {
        saved: "บันทึกข้อมูลเรียบร้อยแล้ว.",
        saveError: "ไม่สามารถบันทึกบันทึกนี้ได้ โปรดลองอีกครั้ง.",
        invalid: "กรุณาตรวจสอบช่องที่มีการเน้น แล้วลองใหม่อีกครั้ง.",
      },
    },
    trials: {
      breadcrumb: "การทดลองทางคลินิก",
      pageTitle: "ค้นหาการทดลองทางคลินิก",
      pageDescriptionTemplate:
        "{name} ผลลัพธ์เหล่านี้ผสานคำแนะนำจาก Polaris เข้ากับการค้นคว้าเชิงลึก ช่วยให้คุณตรวจสอบคุณสมบัติ ใช้ตัวกรอง และสร้างสรุปที่แบ่งปันกับทีมดูแลได้อย่างมั่นใจ.",
      matching: {
        title: "เครื่องจับคู่การทดลองทางคลินิก",
        statusLabels: {
          pending: "รอดำเนินการ",
          queued: "อยู่ในคิว",
          processing: "กำลังประมวลผล",
          completed: "เสร็จสิ้น",
          failed: "ล้มเหลว",
          idle: "ยังไม่ได้เริ่มการจับคู่",
        },
        descriptions: {
          recently: "เมื่อไม่นานมานี้",
          completed: "การรันล่าสุดเสร็จสิ้น {time}",
          failed: "ความพยายามล่าสุด ({time}) ล้มเหลว",
          failedWithError: "ความพยายามล่าสุด ({time}) ล้มเหลว: {error}",
          processing: "กำลังจับคู่อยู่ อาจใช้เวลาสองสามนาที",
          queued: "กำลังรอคิวเพื่อประมวลผลคำขอจับคู่ล่าสุด",
          idle: "เริ่มการจับคู่การทดลองเพื่อสร้างคำแนะนำ",
        },
        matches: {
          singular: "บันทึก {count} การทดลองจากการรันครั้งล่าสุด",
          plural: "บันทึก {count} การทดลองจากการรันครั้งล่าสุด",
          none: "ยังไม่มีการทดลองที่บันทึกไว้",
        },
        updatedLabel: "อัปเดต {time}",
        assessment: {
          label: "ระดับความลึกของการประเมิน",
          descriptionTemplate:
            "เราจะประเมินอย่างละเอียดสำหรับ {limit} การทดลองแรก (สูงสุด {max}) {hint}",
          selectAria: "ตัวเลือกความลึกของการประเมิน",
          placeholder: "เลือกระดับความลึก",
          optionTemplate: "การทดลองอันดับ {count}",
          hints: {
            fastest: "โหมดเร็วที่สุด (~15 วินาที)",
            balanced: "ความลึกสมดุล (~30-45 วินาที)",
            deeper: "ตรวจละเอียดมากขึ้น (~1 นาที)",
            thorough: "ตรวจละเอียดที่สุด (~2+ นาที)",
          },
        },
        buttons: {
          running: "กำลังจับคู่...",
          rerun: "จับคู่ซ้ำ",
          start: "เริ่มการจับคู่",
        },
        paymentRequiredToast: "เพิ่มเครดิตเพื่อรันการจับคู่การทดลองหรือการประเมิน",
      },
      empty: {
        title: "กำลังช่วยค้นหาการทดลองที่เหมาะกับคุณ",
        description:
          "เมื่อ Polaris วิเคราะห์เวชระเบียนของคุณแล้ว การทดลองทางคลินิกที่อาจเหมาะกับโปรไฟล์สุขภาพของคุณจะปรากฏที่นี่.",
        ctaLabel: "กลับไปยังเอกสาร",
      },
      wizard: {
        eligibility: {
          title: "ประเมินคุณสมบัติ",
          description:
            "ทบทวนการทดลองที่เหมาะสมที่สุดและดูว่าข้อมูลของคุณสอดคล้องกับเกณฑ์อย่างไร.",
        },
        filters: {
          title: "กรองและจัดทำรายการสั้น",
          description:
            "ใช้ตัวกรอง เช่น สถานที่และระยะการทดลอง เพื่อลดจำนวนตัวเลือกให้แคบลง.",
        },
        share: {
          title: "แบ่งปันสรุป",
          description: "สร้างสรุปที่อ่านง่ายเพื่อแบ่งปันกับแพทย์หรือทีมสนับสนุนของคุณ.",
        },
      },
      hero: {
        title: "ผู้ช่วยค้นหาการทดลองทางคลินิก",
        descriptionTemplate:
          "{name} ผลลัพธ์เหล่านี้ผสานคำแนะนำจาก Polaris เข้ากับการค้นคว้าเชิงลึก ช่วยให้คุณตรวจสอบคุณสมบัติ ใช้ตัวกรอง และสร้างสรุปที่แบ่งปันได้อย่างมั่นใจ.",
      },
      eligibility: {
        headerTitle: "การทดลองที่เหมาะกับคุณมากที่สุด",
        headerDescriptionTemplate:
          "Polaris วิเคราะห์การทดลอง {total} รายการ และเลือกการทดลองที่ดูเหมาะสมที่สุดกับโปรไฟล์สุขภาพของคุณ.",
        continueToFilters: "ไปยังตัวกรอง",
        labels: {
          location: "สถานที่",
          score: "คะแนน",
          matchedCriteria: "เกณฑ์ที่ตรงกัน",
          noCriteria: "ยังไม่ได้ระบุเกณฑ์",
          nextSteps: "ขั้นตอนถัดไป / ข้อมูลที่ยังขาด",
          nothingOutstanding: "ไม่มีประเด็นค้างอยู่",
          matchedOn: "จับคู่เมื่อ {time}",
        },
        infoTitle: "Polaris ให้คะแนนการจับคู่ของคุณอย่างไร",
        infoDescription:
          "ระบบให้คะแนนจะพิจารณาตัวชี้วัดทางชีวภาพ ระยะของโรค การรักษาที่เคยได้รับ และสถานที่ของคุณ การทดลองที่ได้คะแนนสูงมักมีความเหมาะสมสูง และอาจต้องการเพียงข้อมูลเพิ่มเติมเล็กน้อยเพื่อยืนยันคุณสมบัติ.",
        badge: {
          recommendation: "คำแนะนำจาก Polaris",
          research: "จากการค้นคว้าเชิงลึก",
        },
        statusUnknown: "สถานะไม่ระบุ",
      },
      filterBar: {
        country: "ประเทศ",
        decision: "การตัดสินใจ",
        phase: "ระยะ",
        copySelected: "คัดลอกที่เลือก ({count})",
        showingTemplate: "{count} การทดลอง",
      },
      filters: {
        headerTitle: "กรองและจัดทำรายการสั้น",
        subtextTemplate:
          "แสดง {shown} จาก {total} การทดลองที่พบ เลือกการทดลองที่คุณต้องการใส่ไว้ในสรุปเพื่อแบ่งปัน.",
        recruitingFocus: "เน้น {count} การทดลองที่กำลังเปิดรับผู้เข้าร่วมอยู่ตอนนี้.",
        recruitingDisabled: "แสดงทุกสถานะรวมถึงการทดลองที่ปิดแล้ว.",
        actions: {
          selectAllFiltered: "เลือกทั้งหมดที่ผ่านการกรอง",
          clearSelection: "ล้างการเลือก",
          continueToShare: "ดำเนินการต่อไปยังสรุป",
        },
        groups: {
          location: "สถานที่",
          decision: "การตัดสินใจ",
          status: "สถานะ",
          all: "ทั้งหมด",
          recruiting: "กำลังรับสมัคร",
          statusHint: "ตัวกรองรับสมัครจะแสดงการทดลองที่ยังรับผู้เข้าร่วมก่อนเป็นอันดับแรก.",
        },
        card: {
          sourceRecommendation: "คำแนะนำ",
          sourceResearch: "จากการค้นคว้า",
          statusUnknown: "สถานะไม่ระบุ",
          phasePrefix: "ระยะ {phase}",
          remote: "ทางไกล",
          scoreLabel: "คะแนน {score}",
          lastAssessed: "ประเมินครั้งล่าสุด {time}",
          origin: "แหล่งที่มา: {origin}",
          includeInSummary: "ใส่ในสรุป",
          selected: "เลือกแล้ว",
          addToSummary: "เพิ่มในสรุป",
        },
        empty: "ไม่พบการทดลองที่ตรงกับตัวกรองในตอนนี้ ลองผ่อนคลายเกณฑ์ให้กว้างขึ้นเล็กน้อย.",
      },
      share: {
        headerTitle: "สรุปพร้อมแบ่งปัน",
        headerDescription:
          "เลือกการทดลองที่คุณต้องการเน้น และสร้างสรุปที่คัดลอกไปวางและส่งต่อให้ทีมสนับสนุนหรือแพทย์ได้ทันที.",
        actions: {
          back: "ย้อนกลับ",
          preparing: "กำลังเตรียม…",
          copySummary: "คัดลอกสรุป ({count})",
        },
        info: {
          title: "ทำไมจึงควรแบ่งปันสรุปนี้?",
          description:
            "สรุปนี้รวบรวมข้อมูลสำคัญของการทดลอง คะแนนคุณสมบัติ และรายละเอียดหลัก ๆ เพื่อให้ทีมดูแลของคุณช่วยตัดสินใจได้รวดเร็วขึ้น คุณยังสามารถใช้สรุปนี้กับผู้ช่วย Polaris เพื่อช่วยวางแผนขั้นตอนถัดไปได้ด้วย.",
          openAssistant: "เปิดพื้นที่ทำงานผู้ช่วย",
        },
        selectedTrials: "การทดลองที่เลือก",
        adjustFilters: "ปรับตัวกรองเพื่อดูการทดลองที่สามารถนำมาใส่ในสรุปได้.",
        summaryPreview: "ตัวอย่างสรุป",
        readyBadge: "พร้อมแบ่งปัน",
        placeholder:
          "เลือกการทดลองที่ต้องการ แล้วกด “คัดลอกสรุป” เพื่อสร้างสรุปสำหรับแบ่งปัน.",
        toasts: {
          copied: "คัดลอกสรุปไปยังคลิปบอร์ดแล้ว",
          readyTitle: "เตรียมสรุปเรียบร้อย",
          readyDescription: "คุณสามารถคัดลอกข้อความจากตัวอย่างด้านล่างได้",
          selectAtLeastOne: "โปรดเลือกอย่างน้อยหนึ่งการทดลองเพื่อใส่ในสรุป",
        },
      },
      detailModal: {
        title: "รายละเอียดการทดลอง",
        viewOnCtGov: "ดูบน ClinicalTrials.gov",
        close: "ปิด",
        sections: {
          overview: "ภาพรวม",
          eligibility: "การประเมินคุณสมบัติ",
          criteria: "เกณฑ์ที่ตรงกัน",
          missingInfo: "ข้อมูลที่ยังขาด",
        },
        labels: {
          nctId: "NCT ID",
          title: "ชื่อการทดลอง",
          status: "สถานะ",
          phase: "ระยะการทดลอง",
          location: "สถานที่",
          sponsor: "ผู้สนับสนุน",
          decision: "การตัดสินใจ",
          rationale: "เหตุผลประกอบ",
          matchLevel: "ระดับความเหมาะสม",
          score: "คะแนน",
          matchedOn: "จับคู่เมื่อ",
          source: "แหล่งข้อมูล",
          origin: "จับคู่ผ่าน",
          none: "ไม่มี",
          notSpecified: "ไม่ระบุ",
        },
      },
    },
    guidelines: {
      breadcrumb: "Guidelines",
      pageTitle: "Guideline Analysis",
      pageDescription:
        "Polaris translates established clinical guidelines (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
      empty: {
        title: "Ready for Your Guideline Analysis",
        description:
          "As you add more health records, Polaris will compare your care plan against established clinical guidelines and show you how it aligns.",
        cta: "Upload documents",
      },
      secondOpinion: {
        title: "رأي ثانٍ بالذكاء الاصطناعي",
        form: {
          placeholder: "اختياري: اكتب أسئلة أو مخاوف محددة",
          generate: "إنشاء رأي ثانٍ",
          generating: "جارٍ إنشاء الرأي الثاني…",
        },
        toasts: {
          draftedTitle: "تم إعداد الرأي الثاني",
          draftedDescription: "أضفنا ملخصًا موجّهًا للأطباء لهذا الدليل الإرشادي.",
          errorTitle: "تعذّر إنشاء الرأي الثاني",
          errorDescription: "يرجى المحاولة لاحقًا.",
        },
        display: {
          draftedAtTemplate: "تمت صياغته {time}",
          recently: "مؤخرًا",
          clinicianOverview: "ملخص سريري",
          keyFindings: "النتائج الرئيسية",
          concerns: "المخاوف",
          recommendedActions: "الإجراءات الموصى بها",
          questionsForOncologist: "أسئلة للطبيب المختص بالأورام",
          promptedWithPrefix: "تم التحفيز بـ:",
        },
      },
      header: {
        badgePending: "insight pending",
        updated: "Updated {time}",
        ringAverageLabel: "Average Alignment",
        ringAverageCaption: "Average score for all: {avg}/100",
        aligned: "aligned",
        partial: "partial progress",
        needsAttention: "need attention",
      },
      howItWorks: {
        title: "How This Analysis Works",
        description:
          "We compare your documented therapies, biomarkers, and follow-up plans against the established clinical pathway for your condition. The scorecards highlight what’s on track, what’s partially complete, and which parts of the guideline may require a discussion with your doctor.",
        badges: {
          nccn: "NCCN-referenced",
          sourced: "Document sourced",
          readyToShare: "Ready to Share",
        },
        actions: {
          askAssistant: "Ask the assistant",
          askAssistantToastTitle: "Assistant ready",
          askAssistantToastDesc:
            "Tell the assistant which guideline to deep dive and it will draft talking points.",
          reviewDocuments: "Review source documents",
          restart: "Restart guideline analysis",
          restartPending: "Restarting...",
          restartToastTitle: "Restart requested",
          restartToastDescription:
            "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
          restartToastErrorTitle: "Restart failed",
          restartToastErrorDescription:
            "We couldn't restart the guideline analysis. Try again in a minute or contact support.",
          analyzeToastTitle: "تم بدء تحليل الإرشادات",
          analyzeToastDescription:
            "نعيد بناء مواءمة NCCN الآن. حدّث الصفحة بعد قليل.",
          analyzeToastErrorTitle: "تعذّر بدء التحليل",
          analyzeToastErrorDescription:
            "يرجى المحاولة مرة أخرى أو التواصل مع الدعم.",
        },
      },
      card: {
        alignmentLabel: "Guideline Alignment",
        updated: "Updated {time}",
        sections: {
          summary: "Summary",
          recommendations: "Recommendations",
          gaps: "Gaps to address",
          education: "Education",
        },
        statusPending: "status pending",
        status: {
          analysisFailed: "การวิเคราะห์ล้มเหลว",
          initializing: "กำลังเริ่มต้น...",
          loadingContext: "กำลังโหลดข้อมูลผู้ป่วย...",
          analyzingCompliance: "กำลังวิเคราะห์การปฏิบัติตาม...",
          pending: "รอดำเนินการ...",
        },
        alignmentScore: "Alignment Score: {score} / 100",
      },
      selection: {
        step1Title: "ขั้นตอนที่ 1: เลือกแนวทางการรักษา",
        step1Description:
          "เลือกแนวทางการรักษาทางคลินิกของ NCCN เพื่อใช้วิเคราะห์แผนการดูแลของคุณ",
        getSuggestions: "รับคำแนะนำจาก AI",
        getSuggestionsLoading: "กำลังรับคำแนะนำจาก AI...",
        dividerLabel: "หรือ",
        browseAllLabelTemplate: "ดูแนวทางทั้งหมด ({count})",
        previousAnalysesTitle: "การวิเคราะห์ก่อนหน้า",
        previousAnalysesAnalyzedTemplate: "วิเคราะห์เมื่อ {time}",
        selectedGuidelineTitle: "แนวทางที่เลือก",
        changeButtonLabel: "เปลี่ยน",
        step2Title: "ขั้นตอนที่ 2: เริ่มการวิเคราะห์",
        step2DescriptionTemplate:
          "วิเคราะห์แผนการดูแลของคุณเทียบกับแนวทาง NCCN {guideline}",
        runAnalysis: "▶ เริ่มการวิเคราะห์",
        runAnalysisLoading: "กำลังเริ่มการวิเคราะห์...",
        dialog: {
          title: "แนวทางที่ AI แนะนำ",
          description: "อิงจากเอกสารทางการแพทย์และโปรไฟล์สุขภาพของคุณ",
          analyzing: "กำลังวิเคราะห์ข้อมูลสุขภาพของคุณ...",
          errorHint:
            "อัปโหลดเอกสารทางการแพทย์หรือรอให้การประมวลผลเสร็จแล้วลองใหม่อีกครั้ง",
          confidenceLabel: "ความมั่นใจ:",
          select: "เลือก",
          cancel: "ยกเลิก",
          browseAll: "ดูแนวทางทั้งหมด",
          emptyLoading: "กำลังสร้างคำแนะนำจาก AI...",
          emptyNoSuggestions: "ยังไม่มีคำแนะนำ โปรดอัปโหลดเอกสารทางการแพทย์ก่อน",
          paymentRequiredToast: "เพิ่มเครดิตเพื่อใช้คำแนะนำ AI ต่อไป",
          paymentRequiredMessage: "คุณต้องมีเครดิตเพื่อรับคำแนะนำ AI",
        },
        toasts: {
          guidelineSelectedTemplate: "เลือกแล้ว: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "กำลังวิเคราะห์",
        inProgressDescriptionFallback: "กำลังประมวลผลการวิเคราะห์แนวทางของคุณ...",
        reportTitle: "รายงานกลยุทธ์ 360 องศา",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 รันการวิเคราะห์อีกครั้ง",
        tabs: {
          overview: "ภาพรวม",
          diagnosis: "การวินิจฉัย",
          treatment: "การรักษา",
          toxicity: "ความปลอดภัย",
          holistic: "การใช้ชีวิต",
          questions: "คำถาม",
        },
        legacyBannerTitle: "ตรวจพบรูปแบบการวิเคราะห์เก่า",
        legacyBannerDescription:
          'การวิเคราะห์นี้ถูกสร้างด้วยรูปแบบเวอร์ชันเก่า คลิก "รันการวิเคราะห์อีกครั้ง" ด้านบนเพื่อสร้างรายงานกลยุทธ์แบบครบถ้วน 360 องศา พร้อมส่วนรายละเอียดเกี่ยวกับการวินิจฉัย การรักษา ความปลอดภัย และอื่น ๆ',
        legacyBannerUpgradeButton: "อัปเกรดเป็นรายงานแบบครบถ้วน",
      },
      progress: {
        title: "การวิเคราะห์แนวทาง",
        stageLabel: "ความคืบหน้าของขั้นตอน",
        estimatedTime: "โดยปกติใช้เวลา 30-60 วินาที",
        takingLonger: "ใช้เวลานานกว่าปกติ โปรดรอสักครู่...",
        canLeave: "ยังคงดำเนินการอยู่ คุณสามารถออกจากหน้านี้ได้อย่างปลอดภัย",
        retryAttemptTemplate: "ลองใหม่ครั้งที่ {current} จาก {max}",
        stages: {
          queued: {
            title: "อยู่ในคิว",
            description: "การวิเคราะห์ของคุณจะเริ่มในไม่ช้า...",
          },
          preparing: {
            title: "กำลังเตรียม",
            description: "กำลังโหลดข้อมูลผู้ป่วยและประวัติการรักษา...",
          },
          analyzing: {
            title: "กำลังวิเคราะห์",
            description: "กำลังเปรียบเทียบแผนการรักษากับแนวทาง NCCN...",
          },
          completed: {
            title: "เสร็จสิ้น",
            description: "รายงานกลยุทธ์ 360 องศาของคุณพร้อมแล้ว",
          },
          failed: {
            title: "ล้มเหลว",
            description: "ไม่สามารถวิเคราะห์ให้เสร็จสมบูรณ์ โปรดลองอีกครั้ง",
          },
        },
        errors: {
          generic:
            "การวิเคราะห์ล้มเหลว โปรดลองอีกครั้งหรือติดต่อฝ่ายสนับสนุนหากปัญหายังคงมีอยู่",
        },
      },
    },
    secondOpinionPage: {
      title: "ความเห็นที่สองโดยอิสระ",
      description:
        "ขอรับความเห็นที่สองอย่างตรงไปตรงมาโดยอ้างอิงแนวทางของ NCCN เพื่อประเมินความแน่ชัดของการวินิจฉัย หา“ช่องโหว่”ของการรักษา และสรุปขั้นตอนถัดไปที่เหมาะสมกับกรณีของคุณ",
      emptyTitle: "ยังไม่มีการวิเคราะห์แนวทาง",
      emptyDescription: "รันการวิเคราะห์แนวทางก่อนเพื่อเปิดใช้ฟีเจอร์ความเห็นที่สอง",
      section: {
        latestAnalysisTemplate: "การวิเคราะห์ล่าสุด {time}",
        inProgressTitle: "กำลังสร้างความเห็นที่สอง",
        inProgressDescriptionFallback: "กำลังประมวลผลความเห็นที่สองของคุณ...",
        summaryHeading: "สรุปแนวทาง",
        defaultQuestionsHeading: "คำถามทางคลินิกเริ่มต้น",
        defaultQuestionsIntro:
          "ความเห็นที่สองแบบครบถ้วนของเราจะตอบคำถามต่อไปนี้โดยอัตโนมัติ:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "ความมั่นใจในการวินิจฉัย:",
            description:
              "มีขั้นตอนการตรวจวินิจฉัยส่วนใดที่ยังขาดไป หรือควรมีการตรวจเพิ่มเติมหรือไม่?",
          },
          treatment: {
            title: "ความสอดคล้องของการรักษา:",
            description:
              "แผนการรักษาปัจจุบันสอดคล้องกับแนวทาง NCCN ล่าสุดและหลักฐานทางคลินิกหรือไม่?",
          },
          alternatives: {
            title: "ทางเลือกการรักษาอื่น ๆ:",
            description:
              "มีการรักษาอื่นที่แนวทางแนะนำ หรือมีการทดลองทางคลินิกที่ควรพิจารณาหรือไม่?",
          },
          biomarkers: {
            title: "โอกาสจากตัวบ่งชี้ชีวภาพ:",
            description:
              "จากตัวบ่งชี้ชีวภาพที่มีอยู่ มีการรักษาแบบมุ่งเป้าหรือการแพทย์แม่นยำที่ควรนำมาพิจารณาหรือไม่?",
          },
          gaps: {
            title: "ช่องว่างที่สำคัญ:",
            description:
              "ขั้นตอนถัดไปที่สำคัญที่สุด หรือช่องว่างของข้อมูลที่ควรได้รับการแก้ไขมีอะไรบ้าง?",
          },
        },
      },
      form: {
        summaryToggleLabel: "เพิ่มคำถามเฉพาะที่อยากให้เน้น (ไม่บังคับ)",
        questionLabel: "คำถามเฉพาะของคุณ",
        counterTemplate: "{count} / 500 ตัวอักษร",
        placeholder:
          "เช่น เราควรพิจารณาเปลี่ยนไปใช้การรักษาแบบผสมผสานจากผลสแกนล่าสุดหรือไม่?",
        helper: "คำถามนี้จะถูกตอบเพิ่มจากคำถามทางคลินิกเริ่มต้นด้านบน",
        submitLabel: "ขอความเห็นที่สอง",
        submitQueuedLabel: "อยู่ในคิว",
        queuedHelper: "เราจะแจ้งให้คุณทราบเมื่อรายงานพร้อมแล้ว (ปกติใช้เวลา 2–5 นาที)",
      },
      list: {
        noOpinionYet: "ยังไม่มีความเห็นที่สองสำหรับแนวทางนี้",
      },
      toasts: {
        queuedTitle: "ส่งคำขอความเห็นที่สองแล้ว",
        queuedDescriptionTemplate: "{guideline} จะได้รับการอัปเดตภายในไม่กี่นาที",
        errorTitle: "ไม่สามารถเพิ่มความเห็นที่สองในคิวได้",
        paymentRequired: "เพิ่มเครดิตเพื่อขอความเห็นที่สอง",
      },
      jobs: {
        title: "งานประมวลผลความเห็นที่สองล่าสุด",
        description: "ประวัติการประมวลผล 10 คำขอล่าสุด",
        columns: {
          guideline: "แนวทาง",
          status: "สถานะ",
          attempts: "จำนวนครั้งที่ลอง",
          queued: "อยู่ในคิว",
          completed: "เสร็จสมบูรณ์",
          error: "ข้อผิดพลาด",
        },
      },
      progress: {
        title: "การวิเคราะห์ความเห็นที่สอง",
        stageLabel: "ความคืบหน้าของด่าน",
        estimatedTime: "ปกติจะใช้เวลา 1–2 นาที",
        takingLonger: "ใช้เวลานานกว่าปกติ โปรดรอสักครู่...",
        canLeave: "ยังคงประมวลผลอยู่ คุณสามารถออกจากหน้านี้ได้อย่างปลอดภัย",
        retryAttemptTemplate: "ความพยายามในการลองใหม่ {current} จาก {max}",
        unknownGuideline: "การวิเคราะห์แนวทาง",
        stages: {
          queued: {
            title: "อยู่ในคิว",
            description: "การวิเคราะห์ความเห็นที่สองของคุณจะเริ่มในเร็วๆ นี้...",
          },
          loadingAnalysis: {
            title: "กำลังโหลดการวิเคราะห์",
            description: "กำลังโหลดการวิเคราะห์แนวทางและบริบทของผู้ป่วย...",
          },
          generatingOpinion: {
            title: "กำลังสร้างความเห็น",
            description:
              "กำลังวิเคราะห์แผนการรักษาและสร้างการประเมินทางคลินิกอย่างอิสระ...",
          },
          completed: {
            title: "เสร็จสมบูรณ์",
            description: "รายงานความเห็นที่สองของคุณพร้อมแล้ว",
          },
          failed: {
            title: "ล้มเหลว",
            description: "ไม่สามารถทำการวิเคราะห์ให้เสร็จ โปรดลองอีกครั้ง",
          },
        },
        errors: {
          generic:
            "การวิเคราะห์ล้มเหลว โปรดลองอีกครั้งหรือติดต่อฝ่ายสนับสนุนหากปัญหาขยายกว้างขึ้น",
        },
      },
    },
    deepSearch: {
      breadcrumb: "البحث العميق",
      pageTitle: "بحث عميق",
      pageDescription:
        "تشغيل سير عمل متكرر لـ Gemini + Google Search لاستخراج خيارات علاج حديثة وأدلة سريرية ومراجع ملائمة لملفك.",
      newSearch: {
        label: "عمّ نبحث؟",
        title: "ابدأ بحثًا جديدًا",
        description: "اشرح السؤال السريري أو القرار الذي تريد استكشافه.",
        placeholder:
          "مثال: دراسة العلاجات الموجّهة واستراتيجيات الدمج لسرطان الثدي ER+/HER2- النقيلي بعد تقدّم CDK4/6.",
        button: "ابدأ البحث العميق",
        buttonLoading: "جارٍ بدء البحث العميق…",
        helper:
          "سنُجري بحثًا عميقًا من ثلاث جولات باستخدام Google Search Grounding: نبدأ واسعًا، ثم نتعمق في المسارات الواعدة، ثم نتحقق بالدراسات الحالة والتجارب السريرية.",
        badges: {
          geminiWithSearch: "Gemini 3.0 + بحث Google",
          rounds: "الجولات: 3",
          references: "المراجع: اقتباسات مضمّنة + مصادر منسّقة",
        },
        toastSuccess: "เพิ่มการค้นหาเชิงลึกลงในคิวแล้ว เราจะแจ้งให้ทราบเมื่อเสร็จสิ้น",
        toastError: "ไม่สามารถเริ่มการค้นหาเชิงลึกได้ โปรดลองอีกครั้ง",
        paymentRequiredToast: "เพิ่มเครดิตเพื่อเริ่มการค้นหาเชิงลึก",
      },
      previousSearches: {
        title: "عمليات البحث السابقة",
        description:
          "حدّد تقريرًا للاطّلاع على النتائج الكاملة وتفصيل الجولات والمراجع.",
        empty: "لا توجد عمليات بحث بعد. ابدأ البحث العميق الأول أعلاه.",
      },
      reportViewer: {
        disclaimer:
          "ينفّذ البحث العميق ثلاث جولات تلقائية. لا تُعد النتائج بديلاً عن الاستشارة الطبية.",
        emptyTitle: "تقرير البحث العميق",
        emptyDescription: "اختر بحثًا سابقًا لمراجعة النتائج.",
        emptyHelper:
          "ابدأ بحثًا عميقًا جديدًا لإنشاء تقرير مخصّص مع اقتباسات مضمّنة.",
        headerTitle: "Gemini للبحث العميق",
        status: {
          completed: "เสร็จสิ้น",
          failed: "ล้มเหลว",
          researching: "กำลังค้นหา",
          queued: "อยู่ในคิว",
          round1: "รอบที่ 1: การสแกนภาพรวม (กว้าง)",
          round2: "รอบที่ 2: การวิเคราะห์เชิงลึก",
          round3: "รอบที่ 3: การตรวจสอบ",
          generating: "กำลังสร้างรายงานขั้นสุดท้าย...",
        },
        progressLabel: "تقدّم الجولة",
        patientContext: {
          title: "سياق المريض",
          description: "مقتطف وسجلّات المؤشرات الحيوية المرسلة إلى عامل البحث.",
          contextTitle: "مقتطف السياق",
          contextEmpty: "لا يتوفر مقتطف سياق.",
          biomarkerTitle: "ملخص المؤشرات الحيوية",
          biomarkerEmpty: "لا توجد بيانات مؤشرات حيوية.",
        },
        rounds: {
          title: "جولات البحث",
          description: "كل جولة تُبنى على السابقة لاستخراج أدلّة أعلى جودة.",
          awaitingFirst: "بانتظار نتائج الجولة الأولى…",
          queuedTemplate: "ما زال قيد الانتظار {count} جولة.",
          badgeTemplate: "جولة {n}",
          inProgress: "قيد التنفيذ",
          toggleDetails: "تبديل تفاصيل الجولة",
          queryPrefix: "الاستعلام:",
          keyFindings: "النتائج الرئيسية",
          recommendationsTitle: "الخطوات التالية المقترحة",
        },
        mainReport: {
          title: "التقرير الرئيسي",
          description:
            "تصدير Markdown يتم توليده بعد اكتمال جميع الجولات. يتضمن اقتباسات مضمّنة.",
          pending: "سيظهر التقرير النهائي بعد اكتمال جميع الجولات.",
        },
        references: {
          title: "المراجع",
          description: "ترتبط الاقتباسات المضمّنة بقائمة المصادر أدناه.",
        },
      },
      reportCard: {
        status: {
          queued: "قيد الانتظار",
          processing: "قيد المعالجة",
          completed: "مكتمل",
          failed: "فشل",
        },
        inProgress: "قيد التنفيذ",
        citationsLabel: "اقتباسات",
        readyLabel: "التقرير جاهز",
        roundProgressTemplate: "تقدّم الجولة {done} / {total}",
      },
      citations: {
        empty: "ستظهر الاقتباسات هنا بعد اكتمال جولة واحدة على الأقل.",
        viewSource: "عرض المصدر",
        publishedPrefix: "نُشر ",
        accessedPrefix: "تم الوصول في ",
      },
    },
    marketplace: {
      breadcrumb: "มาร์เก็ตเพลสข้อมูล",
      pageTitle: "มาร์เก็ตเพลสสำหรับแบ่งปันข้อมูล",
      pageDescriptionTemplate:
        "{name} คุณสามารถเลือกเข้าร่วมการวิจัยได้ตามเงื่อนไขที่คุณสบายใจ ตรวจสอบแคมเปญ จัดการคำยินยอม และติดตามการจ่ายผลตอบแทนได้จากที่เดียว.",
      empty: {
        title: "ยังไม่พบแคมเปญสำหรับแบ่งปันข้อมูล",
        description:
          "เมื่อ Polaris มีข้อมูลที่จัดโครงสร้างเพียงพอและพบแคมเปญวิจัยที่เหมาะกับคุณ รายการจะแสดงที่นี่.",
        cta: "ตรวจสอบเอกสาร",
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
        title: "กลุ่มการวิจัยที่อาจเหมาะสม",
        description:
          "ทุกคืน ระบบจะเปรียบเทียบตัวกรองของแต่ละกลุ่มการวิจัยกับข้อมูลล่าสุดของคุณ กรุณาตรวจสอบรายการด้านล่างก่อนให้ความยินยอม.",
        empty:
          "ยังไม่มีกลุ่มการวิจัยที่ตรงเงื่อนไข อัปโหลดข้อมูลใหม่หรือกลับมาตรวจสอบอีกครั้งหลังการอัปเดตรอบถัดไป.",
        table: {
          campaign: "แคมเปญ",
          reason: "เหตุผลที่ตรงเงื่อนไข",
          matchedAt: "เวลาที่จับคู่",
        },
        unknownCampaign: "แคมเปญที่ไม่รู้จัก",
        reasonFallback: "ตรงตามเกณฑ์ของกลุ่มการวิจัย",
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
          title: "ประวัติการจ่ายผลตอบแทน",
          empty:
            "ยังไม่มีการจ่ายผลตอบแทน รายการจะปรากฏที่นี่เมื่อมีการประมวลผลชุดการจ่ายเงิน.",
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
            "ยังไม่มีการส่งออกข้อมูล เมื่อมีการแบ่งปันข้อมูล รายการที่มีข้อมูลอ้างอิงการชำระเงินจะแสดงที่นี่.",
          table: {
            exported: "วันที่ส่งออก",
            dataTypes: "ประเภทข้อมูล",
            records: "จำนวนระเบียน",
            paymentStatus: "สถานะการชำระเงิน",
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
      breadcrumb: "ตัวชี้วัดทางชีวภาพ",
      pageTitle: "ติดตามตัวชี้วัดทางชีวภาพ",
      pageDescription:
        "ติดตามผลตรวจทางห้องปฏิบัติการของคุณตามช่วงเวลา เปรียบเทียบกับค่ามาตรฐาน และรับการแจ้งเตือนจาก AI เมื่อมีการเปลี่ยนแปลงสำคัญ.",
      header: {
        showingTemplate:
          "แสดง {biomarkers} ตัวชี้วัด · รวม {readings} รายการ · {flagged} รายการอยู่นอกช่วงปกติ",
        toggleAll: "แสดงทั้งหมด",
        toggleFlaggedOnly: "แสดงเฉพาะค่านอกช่วง",
      },
      empty: "ยังไม่มีผลลัพธ์สำหรับตัวกรองนี้ เพิ่มผลตรวจแรกของคุณเพื่อเริ่มติดตามแนวโน้ม.",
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
        trendAria: "แนวโน้มของ {biomarker}",
        latestValue: "ค่าล่าสุด",
        referenceRange: "ช่วงอ้างอิง",
        date: "วันที่",
        status: "สถานะ",
      },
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
          "บันทึกผลตรวจใหม่เพื่อให้เห็นแนวโน้มล่าสุด และทราบได้ทันทีว่าค่าดังกล่าวอยู่ในหรืออยู่นอกช่วงอ้างอิง.",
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
          saving: "กำลังบันทึก...",
          cancel: "ยกเลิก",
        },
      },
      toasts: {
        saved: "บันทึกค่าตัวชี้วัดทางชีวภาพแล้ว",
        saveError: "ไม่สามารถบันทึกค่าตัวชี้วัดทางชีวภาพได้ โปรดลองอีกครั้ง.",
        invalid: "กรุณาตรวจสอบช่องที่ถูกเน้น แล้วลองอีกครั้ง.",
      },
      categories: {
        trendable: {
          title: "ตัวชี้วัดเนื้องอกและค่าตรวจห้องแล็บ",
          description: "ค่าตัวเลขที่สามารถติดตามแนวโน้มได้เมื่อเทียบกับช่วงอ้างอิงตามเวลา",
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
    },

    settings: {
      menu: {
        account: "บัญชี",
        appearance: "การแสดงผล",
        language: "ภาษา",
        connections: "การเชื่อมต่อ",
        notifications: "การแจ้งเตือน",
        sessions: "เซสชัน",
        password: "รหัสผ่าน",
      },
      pages: {
        account: {
          title: "บัญชี",
          avatar: "อวาตาร์",
          clickToChange: "คลิกที่อวาตาร์เพื่อเปลี่ยนรูปโปรไฟล์",
          nameEmail: "ชื่อและอีเมล",
          currentSignIn: "การเข้าสู่ระบบปัจจุบัน",
          signedInAs: "คุณเข้าสู่ระบบในชื่อ {email}",
          deleteAccount: "ลบบัญชี",
          deleteDescription: "เมื่อลบแล้ว บัญชีของคุณจะถูกลบอย่างถาวรและไม่สามารถกู้คืนได้",
        },
        appearance: {
          title: "การแสดงผล",
          description:
            "ปรับแต่งรูปแบบการแสดงผลของแอป สามารถสลับโหมดกลางวัน/กลางคืนโดยอัตโนมัติได้",
        },
        language: {
          title: "ภาษา",
          description: "ตั้งค่าภาษาที่ต้องการสำหรับเนื้อหาที่สร้างโดย AI และสรุป",
          hint: "การตั้งค่านี้กำหนดภาษาสำหรับเนื้อหาที่สร้างโดย AI และสรุป",
          save: "บันทึกการตั้งค่า",
          saving: "กำลังบันทึก...",
        },
        connections: {
          title: "การเชื่อมต่อ",
          description: "เชื่อมต่อบัญชีของคุณกับบริการของบุคคลที่สามจากรายการด้านล่าง",
        },
        notifications: {
          title: "การแจ้งเตือน",
          description:
            "กำหนดวิธีที่ Polaris ควรแจ้งเตือนคุณเกี่ยวกับการดูแลและการติดตามสุขภาพ.",
          form: {
            cardTitle: "การตั้งค่าการเตือน",
            cardDescription: "ตั้งค่าความถี่ ช่องทางการส่ง และเวลาแจ้งเตือน.",
            enableLabel: "เปิดการเตือน",
            enableDescription:
              "การเตือนรวมถึงสรุปเอกสารประจำวัน สรุปจาก AI และการทดลองทางคลินิกที่ตรงกับเงื่อนไขของคุณ.",
            cadenceLabel: "ความถี่",
            sendTimeLabel: "เวลาแจ้งเตือน (UTC)",
            timezoneLabel: "โซนเวลา",
            timezoneFootnote: "โซนเวลาที่เลือกจะถูกใช้สำหรับการแจ้งเตือนในอนาคต.",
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
            saving: "กำลังบันทึก...",
          },
          upcoming: {
            title: "ตารางการแจ้งเตือนถัดไป",
            description: "ติดตามการแจ้งเตือนครั้งถัดไปและประวัติการส่งล่าสุด.",
            nextReminder: "การเตือนครั้งถัดไป",
            disabled: "ขณะนี้ปิดการใช้งานการเตือนอยู่.",
            recentTitle: "การแจ้งเตือนล่าสุด",
            recentEmpty: "ยังไม่มีการแจ้งเตือนที่ถูกส่ง.",
          },
        },
        email: {
          title: "การแจ้งเตือนทางอีเมล",
          description: "จัดการการตั้งค่าการแจ้งเตือนและการสมัครรับข่าวสารผ่านอีเมลของคุณ.",
          cardTitle: "การตั้งค่าอีเมล",
          cardDescription: "กำหนดว่าเมื่อใดและอย่างไรที่คุณต้องการรับการแจ้งเตือนทางอีเมล.",
          save: "บันทึกการตั้งค่า",
          saving: "กำลังบันทึก...",
          enableLabel: "เปิดการแจ้งเตือนทางอีเมล",
          enableDescription: "รับการแจ้งเตือนจาก Polaris ผ่านอีเมล.",
          frequencyLabel: "ความถี่ของการแจ้งเตือน",
          frequencyHelp: "เลือกความถี่ที่คุณต้องการรับการแจ้งเตือน.",
          digestTimeLabel: "เวลาส่งสรุป",
          digestTimeHelp: "คุณอยากรับสรุปรายวันเวลาใด?",
          categoriesLabel: "หมวดหมู่การแจ้งเตือน",
          categoriesDescription: "เลือกประเภทของการแจ้งเตือนที่คุณต้องการรับ.",
          frequencyOptions: {
            instant: "ทันที",
            daily: "รายวัน",
            weekly: "รายสัปดาห์",
            never: "ไม่ต้องแจ้งเตือน",
          },
          categories: {
            appointments: {
              name: "นัดหมาย",
              description: "รับการแจ้งเตือนเมื่อนัดหมายใกล้ถึงกำหนด.",
            },
            documents: {
              name: "เอกสาร",
              description: "แจ้งเตือนเมื่อมีการอัปโหลดเอกสารใหม่.",
            },
            messages: {
              name: "ข้อความ",
              description: "แจ้งเตือนเมื่อมีข้อความใหม่จากทีมดูแล.",
            },
            biomarkers: {
              name: "ตัวชี้วัดทางชีวภาพ",
              description: "การแจ้งเตือนเกี่ยวกับผลตัวชี้วัดและค่าที่ผิดปกติ.",
            },
            tasks: {
              name: "งานและการเตือน",
              description: "เตือนงานที่ต้องทำและวันที่ครบกำหนด.",
            },
            system: {
              name: "การแจ้งเตือนระบบ",
              description: "อัปเดตระบบและการแจ้งเตือนที่สำคัญของบัญชี.",
            },
            marketing: {
              name: "ข่าวสารและอัปเดต",
              description: "ข่าวอัปเดตผลิตภัณฑ์ เคล็ดลับ และจดหมายข่าว.",
            },
          },
        },
        password: {
          title: "รหัสผ่าน",
          changeTitle: "เปลี่ยนรหัสผ่าน",
          changeDescription:
            "หากคุณตั้งรหัสผ่านไว้แล้ว คุณสามารถอัปเดตรหัสผ่านได้ที่นี่ หากลืมรหัสผ่าน คุณสามารถรีเซ็ตได้จากลิงก์ด้านล่าง.",
          resetTitle: "รีเซ็ตรหัสผ่าน",
          resetDescription:
            "หากคุณลืมรหัสผ่าน คุณสามารถรีเซ็ตได้ที่นี่ หรือหากคุณสมัครผ่าน Github / Google และบริการอื่น ๆ คุณสามารถตั้งรหัสผ่านใหม่จากหน้านี้ได้เช่นกัน.",
          resetCta: "รีเซ็ตรหัสผ่าน ↗",
        },
        sessions: {
          title: "เซสชัน",
          description:
            "หากจำเป็น คุณสามารถออกจากระบบจากทุกเซสชันในเบราว์เซอร์อื่น ๆ ได้ ด้านล่างจะแสดงบางส่วนของเซสชันล่าสุด (อาจไม่ครบทั้งหมด) หากคุณสงสัยว่าบัญชีถูกบุกรุก แนะนำให้เปลี่ยนรหัสผ่านด้วย.",
        },
      },
    },
  },
};

import type { LegalDocumentsContent } from "../legal-documents";

export const legalDocuments = {
  terms: {
    title: "Điều Khoản Dịch Vụ",
    description:
      "Những điều khoản này điều chỉnh việc bạn truy cập và sử dụng nền tảng Polaris, bao gồm ứng dụng web, giao diện di động và các dịch vụ được hỗ trợ bởi AI.",
    sections: [
      {
        heading: "Chấp nhận điều khoản",
        content: [
          "Khi truy cập hoặc sử dụng Polaris, bạn đồng ý với Điều khoản Dịch vụ này và Chính sách Quyền riêng tư của chúng tôi. Polaris là sản phẩm của DPATH PTE. LTD., một công ty Singapore. Polaris là nền tảng phối hợp chăm sóc và quản lý hồ sơ sức khỏe nhằm giúp bệnh nhân và người chăm sóc được ủy quyền sắp xếp thông tin và hợp tác với các nhóm lâm sàng và hỗ trợ. Nếu bạn không đồng ý, vui lòng không sử dụng Dịch vụ.",
        ],
      },
      {
        heading: "Điều kiện sử dụng và tuân thủ pháp luật địa phương",
        content: [
          "Bạn phải từ 18 tuổi trở lên (hoặc độ tuổi thành niên tại nơi bạn sinh sống) để tạo tài khoản. Nếu bạn là người chưa thành niên, cha/mẹ hoặc người giám hộ hợp pháp phải tạo và giám sát tài khoản.",
          "Bạn chỉ được sử dụng Polaris tại các khu vực mà việc sử dụng là hợp pháp và phải tuân thủ mọi luật và quy định địa phương áp dụng, bao gồm các quy định về quyền riêng tư thông tin sức khỏe và xuất khẩu/chuyển dữ liệu.",
        ],
      },
      {
        heading: "Sử dụng dịch vụ",
        content: [
          "Bạn đồng ý sử dụng Polaris chỉ cho các mục đích hợp pháp và theo các điều khoản này. Không tải lên hoặc chia sẻ thông tin sức khỏe của người khác nếu không có sự cho phép rõ ràng của họ. Bạn có trách nhiệm bảo vệ quyền riêng tư của Thông tin Sức khỏe Được Bảo vệ (PHI) và tôn trọng quyền của các thành viên trong nhóm chăm sóc của bạn.",
          "Nền tảng sử dụng các công nghệ tiên tiến, bao gồm các mô hình AI Google Gemini do Google cung cấp, để xử lý tài liệu và cung cấp thông tin chuyên sâu. Nội dung do AI tạo ra chỉ nhằm mục đích thông tin, có thể không đầy đủ hoặc không chính xác và phải được bạn và các chuyên gia y tế của bạn xem xét, xác minh.",
          "Bạn không được lạm dụng Dịch vụ, bao gồm cố gắng truy cập dữ liệu không được phép, can thiệp vào nền tảng hoặc đảo ngược kỹ thuật/thu thập tự động phần mềm, trừ khi pháp luật cho phép.",
        ],
      },
      {
        heading: "Tài khoản người dùng & bảo mật",
        content: [
          "Bạn chịu trách nhiệm giữ bí mật thông tin đăng nhập và mọi hoạt động diễn ra trong tài khoản. Chúng tôi áp dụng các biện pháp bảo mật nghiêm ngặt, bao gồm xác thực dựa trên tiêu đề yêu cầu và mã hóa, nhằm bảo vệ tài khoản của bạn.",
          "Hãy thông báo ngay cho bộ phận hỗ trợ Polaris nếu có sử dụng trái phép hoặc nghi ngờ vi phạm bảo mật. Chúng tôi có quyền tạm ngưng tài khoản có hoạt động bất thường hoặc vi phạm chính sách bảo mật.",
        ],
      },
      {
        heading: "Hợp tác với đội hỗ trợ",
        content: [
          "Polaris cho phép bạn mời người thân, bạn bè hoặc chuyên gia vào “Đội Hỗ Trợ” của mình. Bạn kiểm soát các quyền hạn của từng thành viên, bao gồm quyền truy cập tài liệu, chỉ số sinh học hoặc nhắn tin.",
          "Mọi hành động của thành viên Đội Hỗ Trợ trong Không Gian Hỗ Trợ đều được ghi lại trong nhật ký kiểm toán không thể chỉnh sửa nhằm đáp ứng yêu cầu tuân thủ và bảo mật. Bạn chịu trách nhiệm quản lý những người có thể truy cập dữ liệu sức khỏe của mình.",
        ],
      },
      {
        heading: "Thanh toán & phần thưởng",
        content: [
          "Một số tính năng hoặc dịch vụ cao cấp có thể được tính phí thông qua bộ xử lý thanh toán của chúng tôi, Stripe. Phí, thuế và điều khoản thanh toán sẽ được hiển thị khi mua. Tất cả các khoản phí không được hoàn lại trừ khi pháp luật yêu cầu khác.",
          "Polaris có thể triển khai chương trình phần thưởng cung cấp ưu đãi như thẻ quà tặng Amazon để khuyến khích người dùng. Phần thưởng được xử lý qua API của nhà cung cấp bên thứ ba và tuân theo điều khoản của từng đơn vị phát hành.",
        ],
      },
      {
        heading: "Quyền sở hữu dữ liệu & giấy phép",
        content: [
          "Bạn giữ toàn quyền sở hữu đối với các tài liệu y tế và thông tin sức khỏe cá nhân tải lên Polaris. Khi tải nội dung lên, bạn cấp cho chúng tôi giấy phép có giới hạn, không độc quyền để lưu trữ, xử lý, mã hóa và hiển thị thông tin này nhằm cung cấp dịch vụ Polaris cho bạn và đội ngũ chăm sóc được chỉ định.",
        ],
      },
      {
        heading: "Tính sẵn có của dịch vụ và thay đổi",
        content: [
          "Nền tảng của chúng tôi được xây dựng trên kiến trúc edge phân tán (Cloudflare Workers) nhằm đạt tính sẵn có cao. Tuy nhiên, chúng tôi không đảm bảo hoạt động liên tục hoặc không lỗi, và dịch vụ có thể bị gián đoạn tạm thời để bảo trì, cập nhật hoặc do các yếu tố ngoài tầm kiểm soát.",
          "Chúng tôi có thể sửa đổi, tạm ngừng hoặc ngừng một phần Dịch vụ, hoặc cập nhật các điều khoản này theo thời gian. Nếu thay đổi ảnh hưởng đáng kể đến quyền của bạn, chúng tôi sẽ thông báo hợp lý theo yêu cầu của pháp luật.",
        ],
      },
      {
        heading: "Chấm dứt",
        content: [
          "Chúng tôi có thể đình chỉ hoặc chấm dứt quyền truy cập Polaris bất kỳ lúc nào nếu bạn vi phạm điều khoản, sử dụng sai mục đích nền tảng hoặc theo yêu cầu pháp lý. Bạn có thể đóng tài khoản bất cứ lúc nào trong phần cài đặt.",
          "Sau khi chấm dứt, quyền truy cập của bạn sẽ kết thúc. Chúng tôi sẽ lưu giữ và xóa dữ liệu theo Chính sách Quyền riêng tư và pháp luật áp dụng.",
        ],
      },
      {
        heading: "Từ chối bảo đảm và giới hạn trách nhiệm",
        content: [
          "Polaris được cung cấp theo dạng “nguyên trạng” và “có sẵn”. Trong phạm vi tối đa mà pháp luật cho phép, chúng tôi từ chối mọi bảo đảm, dù rõ ràng hay ngụ ý, bao gồm bảo đảm về khả năng thương mại, phù hợp cho mục đích cụ thể và không vi phạm.",
          "Trong phạm vi tối đa mà pháp luật cho phép, Polaris và các công ty liên kết không chịu trách nhiệm đối với bất kỳ thiệt hại gián tiếp, ngẫu nhiên, đặc biệt, hệ quả hoặc trừng phạt nào, cũng như mất dữ liệu, lợi nhuận hoặc doanh thu. Tổng trách nhiệm của chúng tôi đối với bất kỳ khiếu nại nào liên quan đến Dịch vụ sẽ không vượt quá số tiền bạn đã trả cho Polaris trong 12 tháng trước sự kiện dẫn đến khiếu nại, trừ khi pháp luật yêu cầu mức trách nhiệm cao hơn.",
        ],
      },
      {
        heading: "Luật áp dụng và quyền tài phán",
        content: [
          "Điều Khoản Dịch Vụ này và mọi tranh chấp phát sinh từ hoặc liên quan đến chúng sẽ được điều chỉnh và giải thích theo luật pháp của Cộng hòa Singapore, không tính đến các quy định xung đột pháp luật.",
          "Bạn đồng ý rằng tòa án của Cộng hòa Singapore có thẩm quyền xét xử độc quyền để giải quyết mọi tranh chấp hoặc khiếu nại phát sinh từ hoặc liên quan đến các Điều khoản này.",
        ],
      },
      {
        heading: "Liên hệ",
        content: [
          "Nếu có thắc mắc về Điều Khoản Dịch Vụ, vui lòng liên hệ support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  privacy: {
    title: "Chính Sách Bảo Mật",
    description:
      "Chúng tôi coi trọng quyền riêng tư của bạn. Chính sách này mô tả cách Polaris thu thập, bảo vệ, sử dụng và chia sẻ dữ liệu sức khỏe nhạy cảm của bạn.",
    sections: [
      {
        heading: "Thông tin chúng tôi thu thập",
        content: [
          "Chúng tôi chỉ thu thập thông tin cần thiết để cung cấp dịch vụ, bao gồm:",
          "• Thông tin tài khoản: tên, email, thông tin xác thực.",
          "• Dữ liệu sức khỏe: tài liệu y tế, chỉ số sinh học, sự kiện trên dòng thời gian và các triệu chứng do bạn tự báo cáo.",
          "• Dữ liệu sử dụng: tương tác với nền tảng, truy vấn trợ lý AI và hoạt động của đội hỗ trợ (được ghi lại để kiểm toán).",
          "• Dữ liệu thiết bị: thông tin kỹ thuật như loại trình duyệt và định danh thiết bị nhằm phục vụ an ninh và phân tích.",
        ],
      },
      {
        heading: "Cách chúng tôi sử dụng thông tin",
        content: [
          "Chúng tôi sử dụng dữ liệu của bạn để:",
          "• Cung cấp dịch vụ cốt lõi: lưu trữ tài liệu, xây dựng dòng thời gian sức khỏe và hỗ trợ nhắn tin giữa đội chăm sóc.",
          "• Xử lý bằng AI: sử dụng các mô hình AI Google Gemini (do Google cung cấp) để trích xuất dữ liệu có cấu trúc từ tài liệu và cung cấp thông tin lâm sàng. Dữ liệu gửi đến các mô hình này được xử lý an toàn.",
          "• Cải thiện dịch vụ: dữ liệu tổng hợp và ẩn danh giúp tối ưu hóa hiệu năng nền tảng và trải nghiệm người dùng.",
          "• Tuân thủ quy định: đáp ứng yêu cầu pháp lý, bao gồm nhật ký kiểm tra HIPAA.",
        ],
      },
      {
        heading: "Cơ sở pháp lý và sự đồng ý",
        content: [
          "Chúng tôi xử lý thông tin cá nhân của bạn để cung cấp Dịch vụ, tuân thủ nghĩa vụ pháp lý và khi cần thiết dựa trên sự đồng ý của bạn. Dữ liệu sức khỏe chỉ được xử lý với sự đồng ý rõ ràng của bạn hoặc khi pháp luật cho phép.",
          "Bạn có thể rút lại sự đồng ý bất cứ lúc nào trong phần cài đặt tài khoản hoặc bằng cách liên hệ với chúng tôi, nhưng việc đó có thể hạn chế một số tính năng.",
          "Việc xử lý dữ liệu cá nhân của chúng tôi cũng tuân theo Nghị định 13/2023/NĐ-CP của Việt Nam về bảo vệ dữ liệu cá nhân, quy định các nghĩa vụ về thu thập, sử dụng và tiết lộ dữ liệu cá nhân.",
        ],
      },
      {
        heading: "Chia sẻ & tiết lộ dữ liệu",
        content: [
          "Chúng tôi hạn chế nghiêm ngặt việc chia sẻ dữ liệu với:",
          "• Đội chăm sóc của bạn: thông tin chỉ được chia sẻ với các thành viên Đội Hỗ Trợ và bác sĩ mà bạn mời và cấp quyền.",
          "• Nhà cung cấp dịch vụ: chúng tôi hợp tác với các bên thứ ba đáng tin cậy (ví dụ Cloudflare, Google, Stripe) được ràng buộc hợp đồng để bảo vệ PHI.",
          "• Yêu cầu pháp lý: chúng tôi có thể tiết lộ thông tin nếu luật pháp yêu cầu hoặc để bảo vệ an toàn của người dùng.",
          "• Dữ liệu đã được ẩn danh/tổng hợp: chúng tôi có thể chia sẻ hoặc công bố thông tin đã được ẩn danh hoặc tổng hợp mà không thể nhận dạng bạn một cách hợp lý.",
          "Chúng tôi không bán dữ liệu sức khỏe cá nhân của bạn và không chia sẻ cho mục đích tiếp thị.",
        ],
      },
      {
        heading: "Lưu giữ và xóa dữ liệu",
        content: [
          "Chúng tôi lưu giữ dữ liệu cá nhân và dữ liệu sức khỏe của bạn trong thời gian cần thiết để cung cấp Dịch vụ và đáp ứng các yêu cầu pháp lý, quy định. Thời hạn lưu giữ khác nhau tùy theo loại dữ liệu và khu vực của bạn.",
          "Khi bạn xóa tài khoản, chúng tôi sẽ xóa hoặc ẩn danh dữ liệu của bạn trong thời gian hợp lý, trừ khi cần lưu giữ vì lý do pháp lý, an ninh hoặc kiểm toán.",
        ],
      },
      {
        heading: "Chuyển dữ liệu quốc tế",
        content: [
          "Polaris được lưu trữ trên hạ tầng toàn cầu. Nếu bạn sử dụng Dịch vụ ngoài quốc gia nơi máy chủ của chúng tôi đặt, dữ liệu của bạn có thể được chuyển và xử lý tại các quốc gia khác.",
          "Chúng tôi áp dụng các biện pháp bảo vệ phù hợp cho việc chuyển dữ liệu theo yêu cầu của pháp luật (ví dụ, các điều khoản hợp đồng tiêu chuẩn cho người dùng EEA/Vương quốc Anh).",
        ],
      },
      {
        heading: "Bảo mật dữ liệu",
        content: [
          "Polaris áp dụng các biện pháp an ninh hàng đầu trong ngành:",
          "• Mã hóa: dữ liệu được mã hóa khi truyền (TLS) và khi lưu trữ (AES-GCM), bao gồm phản hồi AI được lưu trong bộ nhớ đệm.",
          "• Kiểm soát truy cập: cơ chế dựa trên vai trò đảm bảo chỉ người dùng được cấp quyền mới truy cập dữ liệu cụ thể.",
          "• Hạ tầng: nền tảng vận hành trên hạ tầng edge an toàn, sẵn sàng đáp ứng HIPAA với mức cách ly nghiêm ngặt.",
        ],
      },
      {
        heading: "Quyền riêng tư của trẻ em",
        content: [
          "Polaris không hướng đến trẻ em dưới 13 tuổi (hoặc độ tuổi tối thiểu khác theo luật địa phương) và chúng tôi không cố ý thu thập dữ liệu cá nhân của trẻ nếu không có sự đồng ý của cha/mẹ.",
          "Nếu bạn cho rằng một trẻ em đã cung cấp dữ liệu cho chúng tôi mà không có sự đồng ý phù hợp, hãy liên hệ để chúng tôi xử lý.",
        ],
      },
      {
        heading: "Quyền và lựa chọn của bạn",
        content: [
          "Bạn có quyền:",
          "• Truy cập và xuất dữ liệu sức khỏe của mình.",
          "• Cập nhật hoặc chỉnh sửa thông tin cá nhân.",
          "• Thu hồi quyền truy cập của thành viên Đội Hỗ Trợ bất cứ lúc nào.",
          "• Xóa tài khoản và dữ liệu liên quan, tuân theo thời gian lưu trữ bắt buộc theo luật.",
          "• Yêu cầu hạn chế hoặc phản đối một số hình thức xử lý và yêu cầu chuyển dữ liệu khi luật địa phương cho phép.",
          "• Khi phù hợp, gửi khiếu nại tới cơ quan bảo vệ dữ liệu tại địa phương của bạn.",
          "Tùy thuộc vào khu vực pháp lý của bạn, bạn có thể có các quyền bổ sung theo luật bảo vệ dữ liệu địa phương, chẳng hạn như quyền xóa dữ liệu, chuyển dữ liệu, hạn chế xử lý hoặc phản đối việc ra quyết định tự động.",
        ],
      },
      {
        heading: "Thay đổi đối với chính sách này",
        content: [
          "Chúng tôi có thể cập nhật Chính sách Quyền riêng tư này theo thời gian. Chúng tôi sẽ đăng phiên bản cập nhật trong Polaris và, nếu có, cập nhật ngày có hiệu lực. Nếu thay đổi ảnh hưởng đáng kể đến quyền của bạn, chúng tôi sẽ thông báo theo yêu cầu của pháp luật.",
        ],
      },
      {
        heading: "Liên hệ",
        content: [
          "Để đặt câu hỏi về quyền riêng tư hoặc thực thi quyền dữ liệu, vui lòng liên hệ Officer phụ trách bảo mật tại support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  medical: {
    title: "Tuyên Bố Miễn Trừ Trách Nhiệm Y Tế",
    description:
      "Những giới hạn quan trọng liên quan đến thông tin y tế và các phân tích do AI tạo ra mà Polaris cung cấp.",
    sections: [
      {
        heading: "Không phải là tư vấn y tế",
        content: [
          "Polaris là công cụ quản lý sức khỏe, không phải nhà cung cấp dịch vụ y tế. Nội dung, bao gồm tóm tắt AI, đối chiếu hướng dẫn NCCN, gợi ý thử nghiệm lâm sàng và dữ liệu dòng thời gian, chỉ nhằm mục đích thông tin và giáo dục.",
          "Việc sử dụng Polaris không hình thành mối quan hệ bác sĩ - bệnh nhân. Thông tin được cung cấp không thể thay thế lời khuyên, chẩn đoán hoặc điều trị y tế chuyên nghiệp.",
        ],
      },
      {
        heading: "Hạn chế và độ chính xác của AI",
        content: [
          "Nền tảng sử dụng Trí tuệ Nhân tạo tiên tiến (AI) để xử lý tài liệu y tế. Dù chúng tôi nỗ lực đảm bảo độ chính xác, mô hình AI có thể mắc lỗi (“ảo giác”) hoặc diễn giải sai dữ liệu lâm sàng phức tạp.",
          "Bạn phải xác minh mọi thông tin do AI tạo ra, các chỉ số sinh học và sự kiện dòng thời gian với hồ sơ y tế gốc, đồng thời tham khảo ý kiến bác sĩ trước khi đưa ra quyết định.",
        ],
      },
      {
        heading: "Hướng dẫn lâm sàng & thử nghiệm",
        content: [
          "Thông tin về hướng dẫn NCCN và thử nghiệm lâm sàng được tổng hợp từ nhiều nguồn dữ liệu phức tạp. Các gợi ý mà nền tảng đưa ra chỉ dựa trên dữ liệu sẵn có và có thể chưa phản ánh phác đồ mới nhất hoặc toàn bộ bức tranh lâm sàng của bạn. Hãy luôn thảo luận với bác sĩ chuyên khoa ung bướu.",
        ],
      },
      {
        heading: "Tình huống khẩn cấp",
        content: [
          "Polaris không được thiết kế để sử dụng trong tình huống khẩn cấp và chúng tôi không theo dõi nền tảng cho các vấn đề y tế khẩn cấp. Nếu bạn gặp tình huống cấp cứu y tế, hãy gọi số khẩn cấp tại địa phương (ví dụ 115 ở Việt Nam hoặc 911 ở Hoa Kỳ) hoặc đến khoa cấp cứu gần nhất ngay lập tức.",
        ],
      },
      {
        heading: "Trao đổi với bác sĩ",
        content: [
          "Hãy luôn hỏi ý kiến bác sĩ hoặc chuyên gia y tế đủ thẩm quyền về các câu hỏi liên quan đến tình trạng sức khỏe của bạn. Đừng bỏ qua hoặc trì hoãn việc tìm kiếm lời khuyên y tế chuyên nghiệp vì những gì bạn đọc trên Polaris.",
        ],
      },
    ],
  },
  security: {
    title: "Bảo mật",
    description:
      "Cách Polaris bảo vệ thông tin sức khỏe nhạy cảm của bạn thông qua các phương pháp bảo mật và cơ sở hạ tầng hàng đầu trong ngành.",
    sections: [
      {
        heading: "Mã hóa dữ liệu",
        content: [
          "Tất cả dữ liệu được truyền đến và từ Polaris đều được mã hóa bằng TLS (Transport Layer Security). Hồ sơ sức khỏe và thông tin cá nhân của bạn được mã hóa khi lưu trữ bằng mã hóa AES-GCM, bao gồm cả các phản hồi AI được lưu trong bộ nhớ đệm.",
          "Các khóa mã hóa được quản lý an toàn và được xoay vòng thường xuyên để duy trì mức độ bảo vệ cao nhất cho dữ liệu nhạy cảm của bạn.",
        ],
      },
      {
        heading: "Xác thực và kiểm soát truy cập",
        content: [
          "Polaris sử dụng xác thực dựa trên header rõ ràng để xác minh mọi yêu cầu. Chúng tôi hỗ trợ các phương thức đăng nhập an toàn bao gồm email/mật khẩu và Google OAuth.",
          "Kiểm soát truy cập dựa trên vai trò đảm bảo chỉ những người dùng được ủy quyền mới có thể truy cập dữ liệu cụ thể. Bạn kiểm soát ai có thể xem hoặc quản lý thông tin sức khỏe của mình thông qua cài đặt quyền chi tiết.",
        ],
      },
      {
        heading: "Bảo mật cơ sở hạ tầng",
        content: [
          "Nền tảng của chúng tôi chạy trên mạng edge toàn cầu của Cloudflare, cung cấp bảo mật cấp doanh nghiệp, bảo vệ DDoS và tính khả dụng cao. Dữ liệu được xử lý trong môi trường an toàn, cách ly.",
          "Chúng tôi áp dụng các chính sách bảo mật mạng nghiêm ngặt, kiểm tra bảo mật thường xuyên và giám sát liên tục để phát hiện và ứng phó với các mối đe dọa tiềm ẩn.",
        ],
      },
      {
        heading: "Ghi nhật ký kiểm toán",
        content: [
          "Tất cả quyền truy cập vào dữ liệu bệnh nhân đều được ghi lại trong nhật ký kiểm toán không thể thay đổi. Điều này bao gồm ai đã truy cập dữ liệu gì, khi nào và những hành động nào đã được thực hiện.",
          "Nhật ký kiểm toán giúp đảm bảo trách nhiệm giải trình và cho phép bạn xem xét hoạt động trên tài khoản của mình bất cứ lúc nào.",
        ],
      },
      {
        heading: "Tuân thủ và tiêu chuẩn",
        content: [
          "Polaris được thiết kế với việc tuân thủ quy định y tế trong tâm trí. Chúng tôi triển khai các biện pháp kiểm soát bảo mật phù hợp với yêu cầu HIPAA để bảo vệ Thông tin Sức khỏe được Bảo vệ (PHI).",
          "Các phương pháp bảo mật của chúng tôi tuân theo các tiêu chuẩn ngành và các phương pháp tốt nhất để bảo vệ dữ liệu y tế.",
          "Ngoài ra, Polaris tuân thủ Nghị định 13/2023/NĐ-CP của Việt Nam về bảo vệ dữ liệu cá nhân, quy định việc thu thập, sử dụng, tiết lộ và bảo vệ dữ liệu cá nhân tại Việt Nam.",
        ],
      },
      {
        heading: "Phát triển an toàn",
        content: [
          "Đội ngũ phát triển của chúng tôi tuân theo các phương pháp lập trình an toàn, bao gồm đánh giá mã thường xuyên, kiểm tra bảo mật tự động và quét lỗ hổng.",
          "Chúng tôi sử dụng so sánh an toàn về thời gian cho các hoạt động nhạy cảm và triển khai các biện pháp bảo vệ chống lại các lỗ hổng web phổ biến (OWASP Top 10).",
        ],
      },
      {
        heading: "Ứng phó sự cố",
        content: [
          "Chúng tôi duy trì kế hoạch ứng phó sự cố để nhanh chóng xử lý bất kỳ sự kiện bảo mật nào. Trong trường hợp không mong muốn xảy ra vi phạm dữ liệu, chúng tôi sẽ thông báo cho người dùng bị ảnh hưởng theo yêu cầu của pháp luật hiện hành.",
          "Nếu bạn phát hiện lỗ hổng bảo mật, vui lòng báo cáo tại security@polaris.dpath.ai.",
        ],
      },
    ],
  },
} satisfies LegalDocumentsContent;

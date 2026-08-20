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
          "Khi truy cập hoặc sử dụng Polaris, bạn đồng ý chịu sự ràng buộc bởi Điều khoản Dịch vụ này và Chính sách Quyền riêng tư của chúng tôi. Polaris là sản phẩm của DPATH PTE. LTD., một công ty Singapore. Polaris là nền tảng điều phối chăm sóc sức khỏe và quản lý hồ sơ sức khỏe nhằm giúp bệnh nhân và người chăm sóc được ủy quyền sắp xếp thông tin và cộng tác với đội ngũ lâm sàng cùng người chăm sóc. Nếu bạn không đồng ý với các điều khoản này, bạn bị nghiêm cấm sử dụng Dịch vụ.",
        ],
      },
      {
        heading: "Điều kiện sử dụng và tuân thủ pháp luật địa phương",
        content: [
          "Bằng việc tạo tài khoản, bạn cam đoan và bảo đảm rằng bạn từ đủ 18 tuổi trở lên (hoặc độ tuổi thành niên tại khu vực tài phán của bạn). Nếu bạn là người chưa thành niên, cha mẹ hoặc người giám hộ hợp pháp phải tạo và giám sát tài khoản.",
          "Bạn chỉ được sử dụng Polaris tại các khu vực mà việc sử dụng là hợp pháp và phải tuân thủ mọi luật và quy định địa phương áp dụng, bao gồm các quy định về quyền riêng tư thông tin sức khỏe và xuất khẩu/chuyển dữ liệu.",
        ],
      },
      {
        heading: "Sử dụng dịch vụ",
        content: [
          "Bạn đồng ý chỉ sử dụng Polaris cho các mục đích hợp pháp và tuân thủ nghiêm ngặt các điều khoản này. Không tải lên hoặc chia sẻ thông tin sức khỏe về một người khác trừ khi bạn có sự ủy quyền rõ ràng của họ. Bạn chịu trách nhiệm bảo vệ quyền riêng tư của Thông tin Sức khỏe Được Bảo vệ (PHI) và tôn trọng quyền của các thành viên trong nhóm chăm sóc của bạn.",
          "Nền tảng sử dụng các công nghệ tiên tiến, bao gồm các mô hình AI Google do Google cung cấp, để xử lý tài liệu và cung cấp thông tin chuyên sâu. Nội dung do AI tạo ra chỉ nhằm mục đích thông tin, có thể không đầy đủ hoặc không chính xác và phải được bạn và các chuyên gia y tế của bạn xem xét, xác minh.",
          "Bạn không được lạm dụng Dịch vụ, bao gồm cố gắng truy cập dữ liệu không được phép, can thiệp vào nền tảng hoặc đảo ngược kỹ thuật/thu thập tự động phần mềm, trừ khi pháp luật cho phép.",
        ],
      },
      {
        heading: "Tài khoản người dùng & bảo mật",
        content: [
          "Bạn chịu trách nhiệm giữ bí mật thông tin đăng nhập và mọi hoạt động diễn ra trong tài khoản. Chúng tôi áp dụng các biện pháp bảo mật nghiêm ngặt, bao gồm xác thực dựa trên tiêu đề yêu cầu và mã hóa, nhằm bảo vệ tài khoản của bạn.",
          "Bạn phải thông báo ngay cho bộ phận Hỗ trợ Polaris về bất kỳ trường hợp sử dụng trái phép hoặc nghi ngờ vi phạm bảo mật nào. Chúng tôi có quyền tạm ngừng các tài khoản có hoạt động đáng ngờ hoặc vi phạm chính sách bảo mật của chúng tôi.",
        ],
      },
      {
        heading: "Hợp tác với đội hỗ trợ",
        content: [
          "Polaris cho phép bạn mời người thân, bạn bè hoặc chuyên gia vào “Đội Hỗ Trợ” của mình. Bạn kiểm soát các quyền hạn của từng thành viên, bao gồm quyền truy cập tài liệu, chỉ số sinh học hoặc nhắn tin.",
          "Các hành động nhạy cảm về bảo mật được hỗ trợ của Người chăm sóc trong Không gian làm việc Hỗ trợ (Support Workspace) được ghi lại để phục vụ kiểm toán và giám sát bảo mật. Phạm vi kiểm toán phải được xác thực cho từng quy trình làm việc. Bạn chịu trách nhiệm quản lý những người có quyền truy cập vào dữ liệu sức khỏe của mình.",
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
          "Bạn giữ toàn quyền sở hữu đối với các tài liệu y tế và thông tin sức khỏe cá nhân mà bạn tải lên Polaris. Bằng việc tải nội dung lên, bạn cấp cho chúng tôi giấy phép có giới hạn, không độc quyền, trên toàn thế giới để lưu trữ, xử lý, mã hóa và hiển thị thông tin này chỉ nhằm mục đích cung cấp các dịch vụ Polaris cho bạn và nhóm chăm sóc được chỉ định của bạn.",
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
          "Trong phạm vi tối đa được pháp luật hiện hành cho phép, Polaris và các chi nhánh của mình sẽ không chịu trách nhiệm đối với các thiệt hại gián tiếp, ngẫu nhiên, đặc biệt, mang tính hệ quả hoặc mang tính trừng phạt, hoặc đối với tổn thất về dữ liệu, lợi nhuận hoặc doanh thu. Tổng trách nhiệm pháp lý của chúng tôi đối với bất kỳ khiếu nại nào liên quan đến Dịch vụ sẽ không vượt quá số tiền bạn đã thanh toán cho chúng tôi trong 12 tháng trước thời điểm xảy ra sự kiện phát sinh khiếu nại, trừ khi pháp luật hiện hành yêu cầu mức trách nhiệm pháp lý cao hơn.",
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
          "• Xử lý AI tùy chọn: Khi một tính năng và các biện pháp kiểm soát triển khai của tính năng đó được bật, dữ liệu có thể được gửi đến các bên xử lý được xác định trong thông báo hiện hành. Hãy xem lại thông báo về tính năng trước khi sử dụng.",
          "• Cải thiện Dịch vụ: Chúng tôi sử dụng dữ liệu đo từ xa vận hành được thiết kế để loại trừ nội dung hồ sơ sức khỏe. Hồ sơ sức khỏe không được phép sử dụng cho mục đích nghiên cứu hoặc cải thiện mô hình khi chưa có sự đồng ý tham gia (opt-in) riêng biệt.",
          "• Hoạt động Pháp lý và Bảo mật: Đáp ứng các nghĩa vụ hiện hành và duy trì các bản ghi kiểm toán bảo mật được hỗ trợ.",
        ],
      },
      {
        heading: "Cơ sở pháp lý và sự đồng ý",
        content: [
          "Chúng tôi xử lý thông tin cá nhân của bạn để cung cấp Dịch vụ, tuân thủ nghĩa vụ pháp lý và khi cần thiết dựa trên sự đồng ý của bạn. Dữ liệu sức khỏe chỉ được xử lý với sự đồng ý rõ ràng của bạn hoặc khi pháp luật cho phép.",
          "Bạn có thể rút lại sự đồng ý bất cứ lúc nào trong phần cài đặt tài khoản hoặc bằng cách liên hệ với chúng tôi, nhưng việc đó có thể hạn chế một số tính năng.",
          "Việc xử lý dữ liệu cá nhân của chúng tôi cũng tuân theo Đạo luật Bảo vệ Dữ liệu Cá nhân Singapore 2012 (PDPA), đạo luật quy định các nghĩa vụ đối với việc thu thập, sử dụng và tiết lộ dữ liệu cá nhân.",
        ],
      },
      {
        heading: "Chia sẻ & tiết lộ dữ liệu",
        content: [
          "Chúng tôi hạn chế nghiêm ngặt việc chia sẻ dữ liệu với:",
          "• Đội chăm sóc của bạn: thông tin chỉ được chia sẻ với các thành viên Đội Hỗ Trợ và bác sĩ mà bạn mời và cấp quyền.",
          "• Nhà cung cấp dịch vụ: Chúng tôi sử dụng các bên xử lý bên thứ ba như Cloudflare, Google và Stripe cho các mục đích đã công bố. Đơn vị vận hành của từng đợt triển khai phải xác minh các hợp đồng hiện hành, khu vực, cài đặt lưu giữ và mọi thỏa thuận đối tác kinh doanh (BAA) bắt buộc trước khi xử lý dữ liệu sức khỏe thuộc diện quản lý.",
          "• Yêu cầu pháp lý: chúng tôi có thể tiết lộ thông tin nếu luật pháp yêu cầu hoặc để bảo vệ an toàn của người dùng.",
          "• Dữ liệu nghiên cứu tùy chọn: Việc tiết lộ dữ liệu phục vụ nghiên cứu yêu cầu phải có sự đồng ý tham gia (opt-in) riêng cho từng chiến dịch và một quy trình phát hành được phê duyệt. Việc ẩn danh hóa giúp giảm bớt nhưng không loại bỏ hoàn toàn rủi ro về quyền riêng tư.",
          "Chúng tôi tuyệt đối KHÔNG bán thông tin sức khỏe cá nhân của bạn hoặc chia sẻ thông tin đó cho các mục đích tiếp thị.",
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
          "Polaris bao gồm các biện pháp kiểm soát bảo mật nhiều lớp cần phải được xác thực cho từng đợt triển khai:",
          "• Mã hóa: TLS bảo vệ dữ liệu khi truyền tải. AES-GCM cấp ứng dụng hiện bảo vệ các bộ nhớ đệm và bí mật (secrets) được chọn; dữ liệu lưu trữ khác dựa trên các biện pháp bảo vệ cơ sở hạ tầng đã được cấu hình.",
          "• Kiểm soát truy cập: cơ chế dựa trên vai trò đảm bảo chỉ người dùng được cấp quyền mới truy cập dữ liệu cụ thể.",
          "• Cơ sở hạ tầng: Nền tảng sử dụng cơ sở hạ tầng edge và các biện pháp kiểm soát cách ly logic. Riêng năng lực cơ sở hạ tầng không tạo nên sự tuân thủ quy định.",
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
          "Đối với các thắc mắc liên quan đến quyền riêng tư hoặc để thực thi các quyền dữ liệu của bạn, vui lòng liên hệ với Cán bộ Phụ trách Quyền riêng tư của chúng tôi tại support@polaris.dpath.ai.",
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
          "Polaris được thiết kế để sử dụng TLS cho việc truyền tải qua mạng. AES-GCM cấp ứng dụng bảo vệ các bộ nhớ đệm và bí mật (secrets) được chọn; hồ sơ sức khỏe và dữ liệu lưu trữ khác dựa trên các biện pháp bảo vệ của nhà cung cấp lưu trữ đã được cấu hình trừ khi đợt triển khai bổ sung mã hóa phong bì (envelope encryption) cấp ứng dụng.",
          "Đơn vị vận hành triển khai phải xác thực việc quản lý khóa, mã hóa lưu trữ, chính sách truy cập, sao lưu, lưu giữ và cài đặt luân chuyển khóa trước khi xử lý dữ liệu nhạy cảm.",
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
          "Polaris ghi lại các sự kiện kiểm toán cho các hành động lâm sàng và nhạy cảm về bảo mật được hỗ trợ. Phạm vi ghi nhận thay đổi tùy theo quy trình làm việc và phải được xác thực; chúng tôi không tuyên bố rằng mọi thao tác đọc dữ liệu đều được ghi lại vào thời điểm hiện tại.",
          "Lịch sử kiểm toán hiện có hỗ trợ việc điều tra và trách nhiệm giải trình, tùy thuộc vào các biện pháp kiểm soát truy cập và thời gian lưu giữ đã được cấu hình.",
        ],
      },
      {
        heading: "Tuân thủ và tiêu chuẩn",
        content: [
          "Polaris bao gồm các biện pháp kiểm soát có thể hỗ trợ các đợt triển khai tuân thủ quy định, nhưng bản thân phần mềm và cơ sở hạ tầng không tự tạo nên sự tuân thủ HIPAA, GDPR hoặc PDPA.",
          "Mỗi đơn vị vận hành phải hoàn thành việc đánh giá pháp lý, bảo mật, hợp đồng và cấu hình theo từng khu vực tài phán cụ thể trước khi xử lý dữ liệu sức khỏe thuộc diện quản lý.",
          "Các luật về quyền riêng tư áp dụng có thể bao gồm HIPAA, GDPR và PDPA của Singapore, tùy thuộc vào đơn vị vận hành, người dùng, mục đích và địa điểm.",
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

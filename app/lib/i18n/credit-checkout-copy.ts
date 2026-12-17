import type { LanguageCode } from "./types";

const english = {
  pending:
    "Your purchase of {credits} credits is awaiting confirmation. If you paid, wait before buying again.",
  credited: "{credits} credits were added to your balance.",
  canceled: "This checkout expired without adding credits.",
  review:
    "This purchase needs a payment review. If you paid, contact support before buying again.",
  exited:
    "You left checkout. This page cannot confirm a payment from the checkout return alone.",
  refresh: "Check payment status",
};

export function getCreditCheckoutCopy(language: LanguageCode) {
  if (language === "zh")
    return {
      pending:
        "正在确认您购买的 {credits} 积分。如果已经付款，请先等待确认，不要重复购买。",
      credited: "{credits} 积分已计入余额。",
      canceled: "此次结账已过期，未增加积分。",
      review:
        "这笔交易需要人工核对。如果已经付款，请先联系支持团队，不要重复购买。",
      exited: "您已离开结账页面。仅凭跳转无法确认付款。",
      refresh: "查看支付状态",
    };
  if (language === "zh-Hant")
    return {
      pending:
        "正在確認您購買的 {credits} 點數。如果已付款，請先等待確認，請勿重複購買。",
      credited: "{credits} 點數已加入餘額。",
      canceled: "此次結帳已過期，未增加點數。",
      review:
        "這筆交易需要人工核對。如果已付款，請先聯絡支援團隊，請勿重複購買。",
      exited: "您已離開結帳頁面。僅憑重新導向無法確認付款。",
      refresh: "查看付款狀態",
    };
  return english;
}

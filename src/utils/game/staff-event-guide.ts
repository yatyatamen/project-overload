import "server-only";

import type { EventCode } from "@/utils/game/event-schedule";
import { PUBLIC_EVENT_GUIDE, type BilingualText } from "@/utils/game/public-event-guide";

export type StaffEventGuideEntry = {
  guardianAction: BilingualText;
  setup: string[];
  statusChanges: string[];
  expectedOutcome: string;
  followUpConnections: string[];
  contingency: string;
};

const noStatusChange = "No status-variable change is specified in the event guide.";
const basicContingency =
  "If the website fails, use the printed event and paper status values; continue the physical game. Event-specific recovery beyond this is NOT SPECIFIED.";

export const STAFF_EVENT_GUIDE: Record<EventCode, StaffEventGuideEntry> = {
  E01: {
    guardianAction: {
      en: "Release physical C08; introduce the basic case background; show the timer and E01 on the public Status Board.",
      zh: "開放實體 C08；介紹案件基本背景；公開 Status Board 顯示計時及 E01。",
    },
    setup: ["C08: 3 copies; Command Centre / Public Notice Board."],
    statusChanges: [noStatusChange],
    expectedOutcome: "E01 is displayed and C08 is physically available. A more specific player conclusion is NOT SPECIFIED.",
    followUpConnections: ["Research timeline / Human impact: C08 is a documented starting source."],
    contingency: basicContingency,
  },
  E02: {
    guardianAction: {
      en: "Set the simulated Power Grid display to 45; release C01 and C04. Never turn off real lights.",
      zh: "將模擬 Power Grid 顯示設為 45；開放 C01、C04。不可熄滅真實燈光。",
    },
    setup: [
      "C01: 3 copies; Open Area — Historical Evidence Board.",
      "C04: 3 copies; R&D / Research Board.",
      "Do not operate real lights, power or network equipment.",
    ],
    statusChanges: ["Power Grid is set to 45 (documented). No other status change is specified."],
    expectedOutcome: "C01 and C04 are released and the fictional board reflects Power Grid 45. Further outcome is NOT SPECIFIED.",
    followUpConnections: ["Research timeline: C04 is compared with C08, C39, C40, C41, C29, C27 and C46."],
    contingency: basicContingency,
  },
  E03: {
    guardianAction: {
      en: "Release C02, C13 and C33.",
      zh: "開放 C02、C13、C33。",
    },
    setup: [
      "C02: 2 copies; R&D / Archive table (Room 215 or another approved table).",
      "C13: 2 copies; R&D / Personnel Archive.",
      "C33: 2 copies; Infrastructure / Dispatch Records.",
      "C47 is also released at T+10: 3 copies plus 1 sealed replacement at the approved Relay / Communications investigation area.",
      "Use only approved tables; never place clues on the Bridge, stairs, exits or restricted areas.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "C02, C13, C33 and C47 are physically available. A unique conclusion about who took a file is NOT SPECIFIED.",
    followUpConnections: ["Ivan & Original Paper: C02, C13 and C33 support the custody investigation; C47 is reviewed alongside the later signal."],
    contingency: basicContingency,
  },
  E04: {
    guardianAction: {
      en: "Release C34; show the MORSE warning at T+12:00, begin the sequence at T+12:30 by default, and make its static text fallback available at T+12:50. The public light loops while active; Guardians may jump its start point from Staff Controls.",
      zh: "開放 C34；預設於 T+12:00 顯示 MORSE 提示、T+12:30 開始序列，並於 T+12:50 提供靜態文字版本。公開燈號會在行動期間持續循環；Guardian 可於工作人員控制台調整開始時間。",
    },
    setup: [
      "C34: 3 copies; Open Area / Fictional Incident Map display.",
      "Do not announce a preview or identify the signal. At T+12:00 show the warning, begin the sequence at T+12:30, and provide static text at T+12:50. The public light loops automatically; Guardians may jump its start point from Staff Controls. Do not reveal a decoded phrase.",
      "If the website fails, use the static printed MORSE sequence. Do not state the decoded phrase.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "C34 is released and MORSE-S1 becomes available at its scheduled time. MORSE is optional and does not unlock an ending.",
    followUpConnections: ["H-001 & Christmas Star: MORSE-S1 is considered with C05, C35, C36, C18, C23, C30, C10 and C24."],
    contingency: "Use the static printed MORSE sequence if the website fails. Never reveal the decoded phrase; otherwise use printed event and paper status values.",
  },
  E05: {
    guardianAction: {
      en: "Release C03, C05 and C35. Do not change status values automatically; only apply a producer-approved signed change table.",
      zh: "開放 C03、C05 及 C35。不要自動改變狀態值；只有在製作人批准並簽署變更表後才可套用。",
    },
    setup: [
      "C03: 3 copies; Cyber Control table.",
      "C05: 3 copies; Infrastructure Relay table, not the Bridge.",
      "C35: 3 sets of tiles; Infrastructure Relay table, not the Bridge.",
    ],
    statusChanges: [
      "No automatic status value change is configured.",
      "Do not infer a real medical alert or apply an undocumented numerical change.",
    ],
    expectedOutcome: "C03, C05 and C35 are physically available. No specific status value or player conclusion is specified.",
    followUpConnections: ["Research timeline / H-001 & Christmas Star: C05 and C35 relate to the later MORSE and H-001 investigation."],
    contingency: basicContingency,
  },
  E06: {
    guardianAction: {
      en: "Release C06, C19, C36, C42 and C45.",
      zh: "開放 C06、C19、C36、C42、C45。",
    },
    setup: [
      "C06: 2 copies; Security / Logistics Evidence table.",
      "C19: 3 copies; Community / Finance Evidence table.",
      "C36: 2 copies; Cyber / Legacy Network Directory.",
      "C42: 3 copies; Community / Patient Feedback board.",
      "C45: 2 copies; Public Affairs / Press Archive.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "The five physical clues are released. Players should record evidence-based differences; a theft conclusion is not specified.",
    followUpConnections: [
      "Research timeline: C45 is compared with C04, C08, C39, C40, C41, C29, C27 and C46.",
      "Red Evidence Box and Human Impact: C06, C19, C42 and C45 occur in the documented evidence chains.",
    ],
    contingency: basicContingency,
  },
  E07: {
    guardianAction: {
      en: "Release C09, C20 and C22; reduce the simulated Network Integrity value.",
      zh: "開放 C09、C20、C22；降低模擬 Network Integrity 數值。",
    },
    setup: [
      "C09: 2 copies; Security / Access Records table.",
      "C20: 2 copies; Community / Finance Evidence table.",
      "C22: 2 copies; Security / Credential Records table.",
      "Do not interact with real network equipment.",
    ],
    statusChanges: [
      "Reduce Network Integrity; the amount and resulting value are NOT SPECIFIED.",
      "Do not invent a threshold or automatic event consequence.",
    ],
    expectedOutcome: "The three physical clues are released and the simulated Network Integrity display is reduced by a Guardian-configured amount.",
    followUpConnections: ["GRINCH System: later compare C12/C26, C27, C29 and C46; do not infer the T+30 operator from later changes."],
    contingency: basicContingency,
  },
  E08: {
    guardianAction: {
      en: "Release C07, C15, C21 and C44.",
      zh: "開放 C07、C15、C21、C44。",
    },
    setup: [
      "C07: 2 copies; Security / Witness Records table.",
      "C15: 2 copies; Security / Personnel Records.",
      "C21: 3 copies; Security / Camera Records table.",
      "C44: 2 copies; Security / Delegated Credential table.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "The four physical records are released. Distinguish direct observations from gaps; a carrier identity is NOT SPECIFIED.",
    followUpConnections: ["Red Evidence Box / Chain of Custody: compare C06, C07, C21, C03, C22, C44, C33, C43, C14, C15 and C24."],
    contingency: basicContingency,
  },
  E09: {
    guardianAction: {
      en: "Release C14, C29, C39, C40 and C41.",
      zh: "開放 C14、C29、C39、C40、C41。",
    },
    setup: [
      "C14: 2 copies; Executive Operations / Calendar file.",
      "C29: 2 copies; Cyber / Document Integrity table.",
      "C39: 2 copies; R&D / Original Memo Archive.",
      "C40: 2 copies; Public Affairs / Memo Archive.",
      "C41: 2 copies; Executive / Memo C document tray.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "The five memos are physically available for comparison. Signature appearance alone is not verification.",
    followUpConnections: [
      "Research timeline: compare C39, C40, C41 and C29 with earlier and later records.",
      "Red Evidence Box and GRINCH System: C14 and C29 are documented supporting records.",
    ],
    contingency: basicContingency,
  },
  E10: {
    guardianAction: {
      en: "Release C17, C23, C37 and C38.",
      zh: "開放 C17、C23、C37、C38。",
    },
    setup: [
      "C17: 2 copies; Infrastructure / Maintenance Records.",
      "C23: 2 copies; Quiet Exchange / Personal Archive.",
      "C37 and C38: 2 copies each; Infrastructure / Simulation Board.",
      "No real venue equipment needs to be operated.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "The four records are released; no unique interpretation of Ivan’s motivation is specified.",
    followUpConnections: ["Ivan & Original Paper, H-001 & Christmas Star, and Human Impact: C23 is included in the documented connections."],
    contingency: basicContingency,
  },
  E11: {
    guardianAction: {
      en: "Release C11, C12, C16, C18, C25, C26, C27, C28, C30, C43 and C46.",
      zh: "開放 C11、C12、C16、C18、C25、C26、C27、C28、C30、C43、C46。",
    },
    setup: [
      "C11: 2 copies; Cyber Secure Archive feed.",
      "C12: 2 copies; Cyber / GRINCH Archive table.",
      "C16: 2 copies; HR Archive / Quiet Exchange table.",
      "C18: 2 copies; Quiet Exchange / Audio Transcript station.",
      "C25: 2 copies; R&D / Historical Event Archive.",
      "C26: 2 copies; Cyber / GRINCH Archive table.",
      "C27: 3 copies; Cyber / GRINCH Modified Policy table.",
      "C28: 2 copies; Quiet Exchange / Recovered Email tray.",
      "C30: 2 copies; Audio / Transcript archive station.",
      "C43: 2 copies; R&D / Paper Archive Checkout ledger.",
      "C46: 2 copies; Cyber / Recovery Mirror table.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "All eleven physical clues are available. Keep the two 23:47 dates separate; later modification time does not identify an earlier operator.",
    followUpConnections: [
      "GRINCH System: compare C12/C26, C27, C29 and C46.",
      "Research timeline, Red Evidence Box and Ivan & Original Paper: C43 and related records appear in the documented chains.",
    ],
    contingency: basicContingency,
  },
  E12: {
    guardianAction: {
      en: "Use the Admin page to publish simulated LOCKDOWN on the public Status Board; process paper task slips in their planned order. Create no physical obstacle.",
      zh: "使用 Admin 頁在公開 Status Board 發布模擬 LOCKDOWN；按既定順序處理紙本 task slips。不可設置實體障礙。",
    },
    setup: [
      "Set only the fictional operation-status label to LOCKDOWN.",
      "Confirm routes, doors and access remain unchanged; do not restrict anyone's movement.",
      "Have departments review the physical Case Board and record findings in writing.",
    ],
    statusChanges: [
      "Operation status: LOCKDOWN (simulated).",
      "No exact change to the four main status variables is specified.",
    ],
    expectedOutcome: "The public board shows the simulated status and departments review the physical Case Board. No physical lockdown occurs.",
    followUpConnections: ["No event-specific puzzle connection or status-variable consequence is specified."],
    contingency: basicContingency,
  },
  E13: {
    guardianAction: {
      en: "Release C10 at T+48.",
      zh: "於 T+48 開放 C10。",
    },
    setup: [
      "C10: 3 copies; R&D / Archive table; display only after E13 is released.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "C10 is available; players review the formal H-001 index label. It is not a cure or sample.",
    followUpConnections: ["H-001 & Christmas Star: C10 is later considered with MORSE-S1, C05, C35, C36, C18, C23, C30 and C24."],
    contingency: basicContingency,
  },
  E14: {
    guardianAction: {
      en: "At T+52, deliver X1 and X2 their separate sealed instructions. Confirm X2's actual envelope delivery in Guardian controls; that server timestamp starts the 90-second private decision window. Never show the original C31 or a role identity publicly.",
      zh: "於 T+52 向 X1 及 X2 分別交付密封指示。在 Guardian 控制台確認 X2 實際收到信封；伺服器時間戳會啟動 90 秒私人決定時限。不得公開顯示 C31 原件或秘密身份。",
    },
    setup: [
      "Prepare two separate sealed C31 paper envelopes for X1 and X2.",
      "Deliver each envelope privately; exact handover location is NOT SPECIFIED.",
      "Record each role assignment before the operation starts and deliver the unique access codes only in the sealed personal packages.",
      "At T+52, confirm X2 envelope delivery only after the physical handoff; the 90-second deadline is server-timestamped from that confirmation.",
      "Do not upload, quote or display the original instruction publicly.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "X1 and X2 receive their separate sealed instructions. X2 can submit exactly one private choice for 90 seconds after confirmed delivery; timeout records NO RESPONSE without choosing for them. The public feed receives only the approved narrative branch message.",
    followUpConnections: ["X2's choice C enables department verification by T+62. E16 at T+63 releases C32; sanitized C31 publication additionally requires two distinct department verifications and X2's exact confirmation."],
    contingency: "If the website fails, deliver the sealed paper instructions and record delivery and any choice on the Guardian paper log. Never publish the original C31 or block E15–E18.",
  },
  E15: {
    guardianAction: {
      en: "Reveal the physical C24 object and Star Tag.",
      zh: "開放 C24 實體物件及 Tag。",
    },
    setup: [
      "C24: one controlled physical object plus two printed label copies; approved Final Recovery display table.",
      "Security maintains custody and permits players to inspect the front and reverse in turns.",
      "Do not open or search inside the hat.",
      "P12 authorization opens at T+57 and authorizes the recovery stage only.",
      "If the website fails, use the paper P12 verification sheet and record the result.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "The physical display is controlled and P12 can be attempted if enabled. A successful authorization does not mean the game is won or preservation is complete.",
    followUpConnections: ["H-001 & Christmas Star: C24 is considered with C10 and the documented MORSE / Relay evidence."],
    contingency: "Use paper P12 verification if the website fails; continue the physical Preservation Form process. Do not open the hat.",
  },
  E16: {
    guardianAction: {
      en: "At T+63, release physical C32 normally. If X2 selected C, publish sanitized C31 only if two different departments verified it by T+62 and X2 entered the exact confirmation.",
      zh: "於 T+63 照常開放實體 C32。如 X2 選擇 C，只有在 T+62 前由兩個不同部門核實，且 X2 輸入指定確認文字，才可公開經消毒的 C31 摘要。",
    },
    setup: [
      "C32: 2 copies; Final Archive / Quiet Evidence table.",
      "Release C32 at the normal E16 schedule, whether or not C31 verification succeeds.",
      "Record two distinct department verifications for source authenticity, command date and audit reference by T+62.",
      "Require X2 to enter exactly CONFIRM C31 PUBLIC RELEASE; never infer consent from choice C.",
      "Never read or publish the full C31 instruction. Publish only the approved summary, redacting routing, access codes, X1/X2 identity and secret metadata.",
    ],
    statusChanges: ["Do not apply automatic status deltas. Public Trust +10 remains disabled until a producer-approved signed status table exists."],
    expectedOutcome: "C32 is available at T+63. Publish sanitized C31 only when the two department verifications and exact X2 confirmation are complete; otherwise keep it private.",
    followUpConnections: ["Ivan & Original Paper and Human Impact: C32 is included in both documented evidence chains."],
    contingency: "If verification or exact confirmation is incomplete at T+63, mark C31 VERIFICATION INCOMPLETE and publish nothing. Release C32 physically and continue the final vote and post-game reveal. If the website fails, use the Guardian paper log.",
  },
  E17: {
    guardianAction: {
      en: "Lock the Final Case File; collect the paper Final Case Report and Preservation Form; begin preservation confirmations and physical voting.",
      zh: "封存 Final Case File；收集紙本 Final Case Report 及 Preservation Form；開始保存確認及實體投票。",
    },
    setup: [
      "Prepare paper Final Case Report, Preservation Form and one ballot per player.",
      "By T+68, verify C10 is in the paper Final Case Report, both sides of C24 are linked to C10, Red Evidence Box chain-of-custody is complete with UNKNOWN fields retained, and three different departments have signed.",
      "Begin the one-ballot-per-player paper vote at T+69; Guardians do not vote.",
      "Do not collect votes or Case Board submissions through the website.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "The physical report, preservation confirmations and vote are collected. Apply only the documented ending rules; see Guardian controls.",
    followUpConnections: [
      "Human Impact: report and vote should retain evidence-supported distinctions and unresolved questions.",
      "Preservation must be complete by T+68. The vote begins at T+69; stop the active game clock at T+75. Apply the documented vote rules after collection.",
    ],
    contingency: "If the website fails, continue with paper report, preservation and ballots. Website failure must not stop the physical game.",
  },
  E18: {
    guardianAction: {
      en: "Open the Staff Reveal only after the investigation and voting have ended.",
      zh: "只在玩家停止調查及投票後開啟 Staff Reveal。",
    },
    setup: [
      "Keep the staff-only reveal material restricted until the physical investigation and vote are complete.",
      "Prepare to distinguish direct evidence, supported inference and unresolved questions.",
      "Ivan's fate remains unconfirmed in the official player-facing reveal.",
    ],
    statusChanges: [noStatusChange],
    expectedOutcome: "Present the post-game reveal after the active timer ends at T+75. The official guide leaves some questions unresolved, including Ivan's fate.",
    followUpConnections: ["Staff Reveal is not a player clue release and must not be published before the T+75 timer has ended."],
    contingency: "If the website fails, conduct the reveal from the printed staff materials after the physical game ends.",
  },
};

export function getStaffEventGuide(eventCode: EventCode) {
  const publicDetails = PUBLIC_EVENT_GUIDE[eventCode];
  const activationProcedure: BilingualText = {
    en: publicDetails.releaseMinute === null
      ? "The Guardian presents this staff-only post-game reveal after the active game timer has ended at T+75; it is not a scheduled in-game release."
      : `The server releases ${eventCode} when authoritative elapsed game time reaches T+${String(publicDetails.releaseMinute).padStart(2, "0")}. An authorized Guardian may manually release it from Admin with a reason; the actual release timestamp and Guardian are recorded. Other scheduled events remain unchanged.`,
    zh: publicDetails.releaseMinute === null
      ? "主遊戲計時於 T+75 結束後，Guardian 才可進行此工作人員專用揭示；這不是遊戲內排程發放。"
      : `伺服器會在權威遊戲經過時間到達 T+${String(publicDetails.releaseMinute).padStart(2, "0")} 時發放 ${eventCode}。獲授權的 Guardian 可在 Admin 輸入原因手動發放；系統會記錄實際發放時間及 Guardian。其他排程事件不受影響。`,
  };
  return {
    eventCode,
    releaseMinute: publicDetails.releaseMinute,
    titleEn: publicDetails.titleEn,
    titleZh: publicDetails.titleZh,
    activationProcedure,
    playerAnnouncement: publicDetails.announcement,
    playerExperience: publicDetails.playerExperience,
    playerActions: publicDetails.playerActions,
    clueIds: publicDetails.clueIds,
    departments: publicDetails.departments,
    locations: publicDetails.locations,
    publicStatusImpact: publicDetails.statusImpact,
    guardianAction: STAFF_EVENT_GUIDE[eventCode].guardianAction,
    setup: STAFF_EVENT_GUIDE[eventCode].setup,
    statusChanges: STAFF_EVENT_GUIDE[eventCode].statusChanges,
    expectedOutcome: STAFF_EVENT_GUIDE[eventCode].expectedOutcome,
    followUpConnections: STAFF_EVENT_GUIDE[eventCode].followUpConnections,
    contingency: STAFF_EVENT_GUIDE[eventCode].contingency,
  };
}


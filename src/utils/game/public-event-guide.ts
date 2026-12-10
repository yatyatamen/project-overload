import "server-only";

import type { EventCode } from "@/utils/game/event-schedule";

export type BilingualText = { en: string; zh: string };

export type PublicEventGuideEntry = {
  releaseMinute: number | null;
  titleEn: string;
  titleZh: string;
  announcement: BilingualText;
  playerExperience: BilingualText;
  playerActions: BilingualText;
  clueIds: string[];
  departments: string[];
  locations: string[];
  statusImpact: BilingualText;
  followUp: BilingualText;
};

const unspecified: BilingualText = { en: "NOT SPECIFIED", zh: "未有指定" };

export const PUBLIC_EVENT_GUIDE: Record<EventCode, PublicEventGuideEntry> = {
  E01: {
    releaseMinute: 0,
    titleEn: "Emergency Deployment",
    titleZh: "緊急部署",
    announcement: {
      en: "The HTW Public Status Board is now active. Star Squad, check your printed role card and confirm your department and role. Project Evergreen records contain inconsistencies; Research Director Ivan is unreachable, and the H-001 index must be protected. Your task is to reconstruct events, preserve sources and decide how the records should be handled. Read your personal role guide first.",
      zh: "HTW Public Status Board 已啟動。Star Squad，請查看自己的紙本角色卡，確認部門及角色。Project Evergreen 原始紀錄出現不一致；Research Director Ivan 失聯，H-001 索引需要保護。你們的工作是重建事件、保存來源，並在最後決定應如何處理紀錄。請先閱讀個人角色包。",
    },
    playerExperience: {
      en: "The public Status Board and shared 75-minute operation begin; Guardians introduce the basic case background.",
      zh: "公開 Status Board 及 75 分鐘行動開始；Guardian 介紹案件基本背景。",
    },
    playerActions: {
      en: "Confirm your printed role and department, read your role guide, and begin reconstructing the record history.",
      zh: "確認紙本角色及部門、閱讀角色包，並開始重建紀錄時間線。",
    },
    clueIds: ["C08"],
    departments: ["All departments"],
    locations: ["Command Centre / Public Notice Board"],
    statusImpact: unspecified,
    followUp: unspecified,
  },
  E02: {
    releaseMinute: 4,
    titleEn: "Christmas Blackout",
    titleZh: "聖誕黑幕",
    announcement: {
      en: "Alert: Some HTW simulation records are temporarily unavailable. This is a fictional in-game failure and does not affect the real venue’s power, lighting or network. Infrastructure should review the public fictional Status Board while other departments continue examining the released physical evidence.",
      zh: "警告：HTW 模擬系統的部分資料暫時不可用。這是遊戲內的模擬故障，不影響真實場地電源、燈光或網絡。請 Infrastructure 檢視公開虛構 Status Board；其他部門繼續查閱已發放的實體證物。",
    },
    playerExperience: {
      en: "A fictional system-data outage is announced on the public board; real venue services remain unaffected.",
      zh: "公開狀態板顯示虛構系統資料故障；真實場地設施不受影響。",
    },
    playerActions: {
      en: "Infrastructure reviews the fictional Status Board; other departments continue with released evidence.",
      zh: "Infrastructure 檢視虛構 Status Board；其他部門繼續查閱已發放證物。",
    },
    clueIds: ["C01", "C04"],
    departments: ["Infrastructure", "All departments"],
    locations: ["Open Area — Historical Evidence Board", "R&D — Research Board"],
    statusImpact: {
      en: "Power Grid is set to 45 in the staff event cue. The documented starting value is 60.",
      zh: "Staff 事件指示將 Power Grid 設為 45；已記錄的起始值為 60。",
    },
    followUp: {
      en: "C04 begins the research-timeline thread; later public and internal records are compared.",
      zh: "C04 開始研究時間線調查；之後會比較公開及內部紀錄。",
    },
  },
  E03: {
    releaseMinute: 8,
    titleEn: "Missing File",
    titleZh: "遺失檔案",
    announcement: {
      en: "System notice: An original paper file from the Research Archive has incomplete checkout and return records. R&D and Security should compare the personnel card, diary and external-support records. Do not assume that a particular person stole the file.",
      zh: "系統通知：Research Archive 的一份原始紙本檔案沒有完整借出及歸還資料。請 R&D 及 Security 比較人事卡、日記及外部支援記錄。請勿假設檔案已被某一人偷走。",
    },
    playerExperience: {
      en: "Players receive notice of a paper-file custody gap and additional scheduled physical records.",
      zh: "玩家收到紙本檔案保管紀錄有缺口的通知，並可查閱按時間發放的實體紀錄。",
    },
    playerActions: {
      en: "R&D and Security compare the personnel card, diary and external-support records; avoid assigning blame without evidence.",
      zh: "R&D 及 Security 比較人事卡、日記及外部支援紀錄；沒有證據前不要指認任何人。",
    },
    clueIds: ["C02", "C13", "C33"],
    departments: ["R&D", "Security", "Infrastructure"],
    locations: [
      "R&D / Archive table (Room 215 or another approved table)",
      "R&D / Personnel Archive",
      "Infrastructure / Dispatch Records",
      "Approved Relay / Communications investigation area",
    ],
    statusImpact: unspecified,
    followUp: {
      en: "The released records can be compared during later cross-department review.",
      zh: "已發放紀錄可供之後跨部門比較。",
    },
  },
  E04: {
    releaseMinute: 12,
    titleEn: "Unknown Signal",
    titleZh: "未知訊號",
    announcement: {
      en: "A previously unlogged signal has appeared in the incident record. Cyber and Infrastructure should compare available communications records and report what can and cannot be confirmed.",
      zh: "事故紀錄出現一項此前未記錄的訊號。請 Cyber 與 Infrastructure 比較現有通訊紀錄，並報告哪些事項可以或仍未能確認。",
    },
    playerExperience: {
      en: "A previously unlogged signal is added to the incident record.",
      zh: "事故紀錄新增一項此前未記錄的訊號。",
    },
    playerActions: {
      en: "Cyber and Infrastructure compare released communications records and record unresolved points. The MORSE notice appears at T+12:00; the signal begins at T+12:30.",
      zh: "Cyber 與 Infrastructure 比較已發放的通訊紀錄，並記錄仍未解決的事項。MORSE 提示於 T+12:00 顯示，訊號於 T+12:30 開始。",
    },
    clueIds: ["C34"],
    departments: ["Cyber", "Infrastructure"],
    locations: ["Open Area / Fictional Incident Map display", "Cyber and Infrastructure work areas"],
    statusImpact: unspecified,
    followUp: {
      en: "Treat the signal as an optional clue; it is not a password, hard gate or ending condition.",
      zh: "訊號屬可選線索，並非密碼、主線門檻或結局條件。",
    },
  },
  E05: {
    releaseMinute: 16,
    titleEn: "Medical Warning",
    titleZh: "研究警示",
    announcement: {
      en: "Simulated research warning: An early record in the EP branch requires review. All infection, virus and isolation values are fictional game indicators, not real medical alerts. R&D should explain the research dates while Cyber and Infrastructure compare the Relay records.",
      zh: "模擬研究警示：EP 分支有一個早期記錄需要重新審查。所有感染、病毒及隔離數值均屬虛構遊戲指標，並非真實醫療警報。請 R&D 說明研究紀錄的日期，Cyber 及 Infrastructure 核對 Relay。",
    },
    playerExperience: {
      en: "A fictional research warning and physical records are released; no real medical or infection alert occurs.",
      zh: "玩家收到虛構研究警示及實體紀錄；不涉及真實醫療或感染警報。",
    },
    playerActions: {
      en: "R&D reviews research dates; Cyber and Infrastructure compare Relay evidence.",
      zh: "R&D 檢視研究日期；Cyber 及 Infrastructure 比較 Relay 證物。",
    },
    clueIds: ["C03", "C05", "C35", "C47"],
    departments: ["R&D", "Cyber", "Infrastructure"],
    locations: ["Cyber Control table", "Infrastructure Relay table (not the Bridge)"],
    statusImpact: {
      en: "The staff cue says to update fictional Status Board values; affected variables and exact values are NOT SPECIFIED.",
      zh: "Staff 指示更新虛構 Status Board 數值；受影響變數及確切數值未有指定。",
    },
    followUp: {
      en: "The research-date and Relay records contribute to later research-timeline and signal review.",
      zh: "研究日期及 Relay 紀錄會供之後檢視研究時間線及訊號時使用。",
    },
  },
  E06: {
    releaseMinute: 20,
    titleEn: "First Lie",
    titleZh: "第一個不一致",
    announcement: {
      en: "A new public-facing document has been recovered. It does not fully match the internal research dates and Project Evergreen budget. Record the differences on the physical Case Board; do not turn a budget change directly into an accusation of theft.",
      zh: "新的對外文件已找到。它與內部研究日期及 Project Evergreen 預算並不完全相同。請把差異記錄在實體 Case Board；不要把預算變動直接寫成盜竊。",
    },
    playerExperience: {
      en: "A public-facing document and supporting physical evidence become available.",
      zh: "玩家可查閱一份對外文件及相關實體證物。",
    },
    playerActions: {
      en: "Record the discrepancy on the physical Case Board and distinguish evidence from an accusation.",
      zh: "把差異記錄在實體 Case Board，並區分證據與指控。",
    },
    clueIds: ["C06", "C19", "C36", "C42", "C45"],
    departments: ["NOT SPECIFIED"],
    locations: [
      "Security / Logistics Evidence table",
      "Community / Finance Evidence table",
      "Cyber / Legacy Network Directory",
      "Community / Patient Feedback board",
      "Public Affairs / Press Archive",
    ],
    statusImpact: unspecified,
    followUp: {
      en: "C19, C20, C23, C32, C42 and C45 are part of the documented human-impact evidence chain.",
      zh: "C19、C20、C23、C32、C42 及 C45 屬於已記錄的人性影響證據鏈。",
    },
  },
  E07: {
    releaseMinute: 24,
    titleEn: "Locked Network",
    titleZh: "網絡受限",
    announcement: {
      en: "Some older GRINCH records are temporarily unavailable on the main display. This is a fictional system-permission event. Cyber should examine the source path while Security reviews access levels and delegated credentials. Do not interact with any real network equipment.",
      zh: "GRINCH 的部分舊記錄暫時不可在主畫面顯示。這是虛構系統權限事件。Cyber 可以協助檢查來源，Security 檢查權限及委派憑證。不要嘗試接觸任何真實網絡設備。",
    },
    playerExperience: {
      en: "Some fictional historical records are absent from the main display; no real network equipment is involved.",
      zh: "虛構系統主畫面暫缺部分舊紀錄；不涉及真實網絡設備。",
    },
    playerActions: {
      en: "Cyber examines the source path; Security reviews access levels and delegated credentials.",
      zh: "Cyber 檢查來源路徑；Security 檢視權限層級及委派憑證。",
    },
    clueIds: ["C09", "C20", "C22"],
    departments: ["Cyber", "Security", "R&D"],
    locations: [
      "Security / Access Records table",
      "Community / Finance Evidence table",
      "Security / Credential Records table",
    ],
    statusImpact: {
      en: "The staff cue says to reduce Network Integrity. The exact new value and change amount are NOT SPECIFIED.",
      zh: "Staff 指示降低 Network Integrity；確切新數值及變更幅度未有指定。",
    },
    followUp: {
      en: "This begins the GRINCH permissions and delegated-credential investigation; later policy evidence is released at T+50.",
      zh: "此事件開始 GRINCH 權限及委派憑證調查；政策證物於 T+50 發放。",
    },
  },
  E08: {
    releaseMinute: 28,
    titleEn: "Silent Witness",
    titleZh: "沉默證人",
    announcement: {
      en: "An anonymous witness statement and camera summary have been released. The witness’s field of view was limited. Security should separate direct observations from what was not seen, then compare the statement with Cyber’s account and credential records.",
      zh: "一份匿名證詞及監控摘要已解鎖。證人看見的範圍有限。請 Security 列出直接觀察和沒有看見的事情，再與 Cyber 核對帳戶及憑證紀錄。",
    },
    playerExperience: {
      en: "An anonymous statement and a limited-view camera summary are released.",
      zh: "玩家收到匿名證詞及視野有限的監控摘要。",
    },
    playerActions: {
      en: "Security separates direct observation from absence of observation; compare the account with Cyber records.",
      zh: "Security 區分直接觀察與未能觀察之事；再與 Cyber 紀錄核對。",
    },
    clueIds: ["C07", "C15", "C21", "C44"],
    departments: ["Security", "Cyber"],
    locations: [
      "Security / Witness Records table",
      "Security / Personnel Records",
      "Security / Camera Records table",
      "Security / Delegated Credential table",
    ],
    statusImpact: unspecified,
    followUp: {
      en: "The documented red-box chain combines dispatch, limited witness view, camera gap, account and credential records; it does not identify a carrier.",
      zh: "已記錄的紅箱線索鏈比較派送、有限目擊、監控缺口、帳戶及憑證紀錄；不能據此確定搬運者身份。",
    },
  },
  E09: {
    releaseMinute: 32,
    titleEn: "Christmas Recording",
    titleZh: "聖誕錄音檔案",
    announcement: {
      en: "The system has recovered a group of internal memos. Compare their dates and distinguish the dates they claim from their actual creation times. Do not treat a familiar-looking signature as a successful verification.",
      zh: "系統恢復一批內部備忘錄。請比較不同日期的文件，以及文件自述日期與建立時間。不要因為簽名看起來熟悉，就當成驗證成功。",
    },
    playerExperience: {
      en: "A group of internal memos becomes available for comparison.",
      zh: "玩家可查閱一批內部備忘錄並互相比較。",
    },
    playerActions: {
      en: "Compare claimed dates with creation times and verify signatures using evidence.",
      zh: "比較文件自述日期與建立時間，並以證據核實簽名。",
    },
    clueIds: ["C14", "C29", "C39", "C40", "C41"],
    departments: ["Security", "R&D", "Cyber"],
    locations: [
      "Executive Operations / Calendar file",
      "Cyber / Document Integrity table",
      "R&D / Original Memo Archive",
      "Public Affairs / Memo Archive",
      "Executive / Memo C document tray",
    ],
    statusImpact: unspecified,
    followUp: {
      en: "C29’s signature-validation issue is relevant to the research-timeline chain; it does not by itself identify who made a document.",
      zh: "C29 的簽章驗證問題與研究時間線調查有關；它本身不能證明文件由誰製作。",
    },
  },
  E10: {
    releaseMinute: 36,
    titleEn: "Internal Investigation",
    titleZh: "內部調查",
    announcement: {
      en: "Facility and personal notes are now available. Infrastructure should reconstruct the fictional system-recovery sequence, while R&D considers Ivan’s personal motivations. No real venue equipment needs to be operated.",
      zh: "設施及個人備忘錄可供查閱。請 Infrastructure 重建虛構系統恢復順序，R&D 整理 Ivan 的個人動機。任何實際場地設備都不需要操作。",
    },
    playerExperience: {
      en: "Facility and personal notes are released; the recovery sequence is fictional.",
      zh: "玩家收到設施及個人備忘錄；系統恢復過程只屬虛構設定。",
    },
    playerActions: {
      en: "Infrastructure reconstructs the simulated recovery sequence; R&D reviews Ivan’s documented motivations.",
      zh: "Infrastructure 重建模擬恢復順序；R&D 檢視文件記錄的 Ivan 動機。",
    },
    clueIds: ["C17", "C23", "C37", "C38"],
    departments: ["Infrastructure", "R&D"],
    locations: [
      "Infrastructure / Maintenance Records",
      "Quiet Exchange / Personal Archive",
      "Infrastructure / Simulation Board",
    ],
    statusImpact: unspecified,
    followUp: {
      en: "C23 is included in the documented H-001/Star and human-impact evidence chains.",
      zh: "C23 同時出現在已記錄的 H-001／聖誕星及人性影響證據鏈。",
    },
  },
  E11: {
    releaseMinute: 40,
    titleEn: "Grinch Protocol",
    titleZh: "GRINCH 政策",
    announcement: {
      en: "The original and modified GRINCH policies are now unlocked. Cyber should compare the original rules with the new settings; R&D should check whether research records remain independently traceable. Remember: the two 23:47 events on December 10 and December 16 are separate events.",
      zh: "GRINCH 的原始政策及修改版現已解鎖。請 Cyber 比較原始版本與新規則，R&D 檢查研究文件是否仍可獨立追溯。記住：12 月 10 日和 12 月 16 日的兩個 23:47 是不同事件。",
    },
    playerExperience: {
      en: "Original and modified GRINCH policy records and related evidence become available.",
      zh: "玩家可查閱 GRINCH 原始及修改政策紀錄和相關證物。",
    },
    playerActions: {
      en: "Cyber compares policy versions; R&D checks independent traceability. Keep the two dates separate.",
      zh: "Cyber 比較政策版本；R&D 檢查獨立追溯能力。兩個日期必須分開處理。",
    },
    clueIds: ["C11", "C12", "C16", "C18", "C25", "C26", "C27", "C28", "C30", "C43", "C46"],
    departments: ["Cyber", "R&D", "Security"],
    locations: [
      "Cyber Secure Archive feed",
      "Cyber / GRINCH Archive table",
      "HR Archive / Quiet Exchange table",
      "Quiet Exchange / Audio Transcript station",
      "R&D / Historical Event Archive",
      "Cyber / GRINCH Modified Policy table",
      "Quiet Exchange / Recovered Email tray",
      "Audio / Transcript archive station",
      "R&D / Paper Archive Checkout ledger",
      "Cyber / Recovery Mirror table",
    ],
    statusImpact: unspecified,
    followUp: {
      en: "The documented GRINCH chain compares the original policy, the December 16 modification, signature issues and the mirror pointer. It does not identify the December 10 operator.",
      zh: "已記錄的 GRINCH 線索鏈比較原始政策、12 月 16 日修改、簽章問題及 mirror pointer；不能據此確定 12 月 10 日操作者。",
    },
  },
  E12: {
    releaseMinute: 44,
    titleEn: "Emergency Lockdown",
    titleZh: "緊急封鎖（模擬）",
    announcement: {
      en: "The HTW simulation has entered LOCKDOWN status. This affects only the public fictional status display and the scheduled order of paper task prompts. No doors or passages will be locked, and nobody’s movement is restricted. Departments should review the physical Case Board and make sure findings are written down, not left only in conversation.",
      zh: "HTW 模擬系統進入 LOCKDOWN 狀態。這只會影響公開虛構狀態板顯示及紙本任務提示的既定次序，不會關門、封鎖通道或限制任何人移動。請各部門檢查實體 Case Board，並確保重要資料已寫下，而非只留在口頭討論。",
    },
    playerExperience: {
      en: "The fictional operation status changes to LOCKDOWN; no physical access or movement is restricted.",
      zh: "虛構行動狀態改為 LOCKDOWN；不會限制實體通行或任何人的移動。",
    },
    playerActions: {
      en: "Review and update the physical Case Board; keep findings recorded in writing.",
      zh: "檢查及更新實體 Case Board，並以書面記錄調查發現。",
    },
    clueIds: [],
    departments: ["All departments"],
    locations: ["Public Status Board", "Physical Case Board"],
    statusImpact: {
      en: "Simulated operation status: LOCKDOWN. No exact change to the four main status variables is specified.",
      zh: "虛構行動狀態：LOCKDOWN。四項主要狀態變數的確切變化未有指定。",
    },
    followUp: unspecified,
  },
  E13: {
    releaseMinute: 48,
    titleEn: "Last Authorization",
    titleZh: "最後授權",
    announcement: {
      en: "The formal H-001 index label is now available. R&D should explain its classification while Security checks the recovery authorization requirements. It is not a cure or sample; use the correct name.",
      zh: "H-001 的正式索引標籤現已開放。請 R&D 解釋 H-001 的分類，Security 檢查回收授權要求。這不是解藥或樣本，請準確使用名稱。",
    },
    playerExperience: {
      en: "The formal index record is released as physical evidence after the E13 authorization cue.",
      zh: "正式索引紀錄於 E13 授權提示後以實體證物形式發放。",
    },
    playerActions: {
      en: "R&D explains the documented classification; Security reviews the recovery-authorization requirements.",
      zh: "R&D 說明文件記錄的分類；Security 檢視回收授權要求。",
    },
    clueIds: ["C10"],
    departments: ["R&D", "Security"],
    locations: ["R&D / Archive table (display only after this event unlocks)"],
    statusImpact: unspecified,
    followUp: {
      en: "C10 opens at T+48 and is later connected with the physical Star Tag at T+57 and the paper Preservation procedure.",
      zh: "C10 於 T+48 開放，之後會與 T+57 展示的實體 Star Tag 及紙本保存程序連結。",
    },
  },
  E14: {
    releaseMinute: 52,
    titleEn: "Kevin's Final Order",
    titleZh: "Kevin 最後命令",
    announcement: {
      en: "EXECUTIVE CONTROL REQUEST RECEIVED. Management has requested that the original records be returned to Executive Control. This is a fictional internal directive, not a real-world safety instruction. Continue to preserve original evidence and verify the command's source and date.",
      zh: "已收到行政控制請求。管理層要求將原始紀錄交回行政控制。這是虛構的內部指令，並非現實安全指示。請繼續保存原始證據，並核實命令的來源及日期。",
    },
    playerExperience: {
      en: "An Executive Control request appears publicly. X1 and X2 receive their separate sealed instructions privately at T+52; no role identity or private document appears publicly.",
      zh: "公開畫面顯示行政控制請求。X1 及 X2 於 T+52 私下收到各自的密封指示；公開畫面不會顯示任何身份或私人文件。",
    },
    playerActions: {
      en: "Continue preserving original evidence and verify the command's source and date. Do not treat the directive as real-world safety instruction or request another player's private package.",
      zh: "繼續保存原始證據並核實命令來源及日期。不要把此指令當成現實安全指示，也不要要求查看其他玩家的私人文件。",
    },
    clueIds: [],
    departments: ["X1/X2 privately (department assignment is NOT SPECIFIED here)"],
    locations: ["Separate sealed paper envelopes; exact handover location NOT SPECIFIED"],
    statusImpact: unspecified,
    followUp: {
      en: "At T+63, only an approved disclosure summary may be read if X2 chose disclosure; the original instruction remains private.",
      zh: "如 X2 選擇披露，T+63 只可讀出已批准摘要；私人指令原件仍須保密。",
    },
  },
  E15: {
    releaseMinute: 57,
    titleEn: "Operation H-001",
    titleZh: "H-001 回收行動",
    announcement: {
      en: "The final display procedure begins. Security should open the red Evidence Box at the approved Final Recovery table and allow players to inspect the front and reverse of the Star Tag in turns. Do not open or search inside the hat. R&D, Cyber and Infrastructure should connect the identifiers to the original index. The Guardian will open the website Final Code page for the team to enter H-001 FINAL AUTHORIZATION; a successful entry must still be followed by the paper Preservation Form.",
      zh: "最終展示程序啟動。請 Security 在已批准的 Final Recovery 桌開啟紅色 Evidence Box，讓玩家輪流查看紅帽及 Star Tag 的正反面。請勿拆開帽子或搜尋內部。R&D、Cyber、Infrastructure 一同把識別資料連回原始索引。Guardian 會在網站開放 Final Code 頁面，讓隊伍輸入一次 H-001 FINAL AUTHORIZATION；輸入成功後，仍要完成紙本 Preservation Form。",
    },
    playerExperience: {
      en: "Players inspect the controlled physical display; Guardian authorization enables P12 at T+57.",
      zh: "玩家查看受控實體展示；Guardian 授權後於 T+57 開啟 P12。",
    },
    playerActions: {
      en: "Security controls the display; R&D, Cyber and Infrastructure connect identifiers to the index. Do not open the hat. Complete paper Preservation after authorization.",
      zh: "Security 管理展示；R&D、Cyber 及 Infrastructure 把識別資料連回索引。不可拆開帽子。核准後完成紙本 Preservation。",
    },
    clueIds: ["C24"],
    departments: ["Security", "R&D", "Cyber", "Infrastructure"],
    locations: ["Approved Final Recovery display table"],
    statusImpact: unspecified,
    followUp: {
      en: "P12 authorizes the recovery stage only; it does not complete preservation, the paper report or the vote.",
      zh: "P12 只核准回收階段，不會自動完成保存、紙本報告或投票。",
    },
  },
  E16: {
    releaseMinute: 63,
    titleEn: "Final Betrayal",
    titleZh: "最後抉擇前的背叛",
    announcement: {
      en: "A final letter from Ivan has been recovered. Place it in the team’s physical Final Archive folder. If X2 chooses to disclose the private instruction, the Guardian reads only the approved disclosure summary and records its source; the instruction cannot be treated as proof of the human operator on December 10.",
      zh: "一封來自 Ivan 的最後信件已恢復。請把它放入隊伍的實體 Final Archive 資料夾。若 X2 選擇公開私人命令，Guardian 只會讀出批准的披露摘要並記錄來源；不可將命令當成 12 月 10 日真人操作者的證明。",
    },
    playerExperience: {
      en: "Ivan’s final letter and C32 are released physically. A C31 summary is published only after two different departments verify it and X2 confirms the REVEAL ORDER.",
      zh: "Ivan 的最後信件及 C32 以實體形式發放。只有在兩個不同部門完成核實並由 X2 確認 REVEAL ORDER 後，才會公開 C31 摘要。",
    },
    playerActions: {
      en: "Add the letter to the physical Final Archive. Review any approved C31 summary as limited information, not proof of a real-world operator.",
      zh: "把信件放入實體 Final Archive。已批准的 C31 摘要只屬有限資料，並非現實操作者身份的證明。",
    },
    clueIds: ["C32"],
    departments: ["All players; X2 only for private choice"],
    locations: ["Final Archive / Quiet Evidence table"],
    statusImpact: unspecified,
    followUp: {
      en: "C32 contributes to the documented Ivan/original-paper and human-impact evidence chains; it does not establish Ivan’s fate.",
      zh: "C32 屬於已記錄的 Ivan／紙本原件及人性影響證據鏈；它不能確定 Ivan 的命運。",
    },
  },
  E17: {
    releaseMinute: 69,
    titleEn: "Final Decision",
    titleZh: "最終決定",
    announcement: {
      en: "Complete the paper Final Case Report with evidence IDs and CONFIRMED, SUPPORTED INFERENCE or UNKNOWN labels. By T+68, include C10, link both sides of C24 to C10, complete Red Evidence Box chain-of-custody with UNKNOWN fields retained, and obtain signatures from three different departments. The one-player-one-ballot vote starts at T+69.",
      zh: "完成紙本 Final Case Report，列出證物 ID，並標示 CONFIRMED、SUPPORTED INFERENCE 或 UNKNOWN。於 T+68 前納入 C10、把 C24 正反面連結至 C10、完成 Red Evidence Box 保管鏈並保留 UNKNOWN 欄位，以及取得三個不同部門簽署。每名玩家一票的投票於 T+69 開始。",
    },
    playerExperience: {
      en: "The vote begins at T+69, after preservation must be complete by T+68.",
      zh: "保存程序須於 T+68 前完成，投票於 T+69 開始。",
    },
    playerActions: {
      en: "Finish the report; complete all four preservation requirements by T+68; cast one paper ballot from T+69.",
      zh: "完成報告；於 T+68 前完成四項保存要求；T+69 起每人投下一張紙本選票。",
    },
    clueIds: [],
    departments: ["All departments", "Security coordinates preservation"],
    locations: ["Physical Case Board and paper forms; exact room NOT SPECIFIED"],
    statusImpact: unspecified,
    followUp: {
      en: "Finish by T+75. The staff-released outcome follows the documented physical preservation and vote rules; no online vote occurs.",
      zh: "須於 T+75 前完成。工作人員按已記錄的實體保存及投票規則公布結果；不設網上投票。",
    },
  },
  E18: {
    releaseMinute: null,
    titleEn: "Post-Game Reveal",
    titleZh: "完整真相揭示",
    announcement: {
      en: "The game is officially over. Guardians will reveal the full hidden timeline, explain which items were direct evidence, which supported only inferences and which questions remain unanswered. Ivan’s fate remains unconfirmed.",
      zh: "遊戲正式結束。Guardians 會讀出完整隱藏時間線，說明哪些證物是真正直接證據、哪些只能支持推論，以及哪些事情在故事中仍然沒有答案。Ivan 的命運仍未確認。",
    },
    playerExperience: {
      en: "Guardians provide the post-game reveal after the investigation and vote have ended.",
      zh: "調查及投票結束後，Guardians 進行遊戲後揭示。",
    },
    playerActions: {
      en: "Stop the timer before Guardians reveal the evidence-based staff timeline; retain uncertainty where the official story leaves questions unresolved.",
      zh: "Guardians 停止計時器後，才揭示以證據為本的工作人員時間線；官方故事仍未解答的問題須保留為未知。",
    },
    clueIds: [],
    departments: ["Guardians"],
    locations: ["NOT SPECIFIED"],
    statusImpact: unspecified,
    followUp: unspecified,
  },
};


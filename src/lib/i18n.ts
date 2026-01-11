export type Language = 'en' | 'zh';

export const translations = {
  en: {
    // Header & Hero
    "app.title": "Pulse.AI",
    "ces.tool": "CES 2026 Tool",
    "attendee.manager": "Attendee Manager",
    "hero.subtitle": "Mobile-first tool for tracking negotiations and notes",
    
    // Stats
    "stats.total": "Total",
    "stats.ai_brands": "Clients/Vendors",
    "stats.investors": "Investors",
    "stats.others": "Others",
    
    // Filters & Controls
    "filters.title": "Filters & Settings",
    "filters.desc": "Manage your view and data",
    "controls.title": "Controls",
    "search.placeholder": "Search name, company...",
    "search.label": "Search",
    "category.label": "Category",
    "status.label": "Neg. Status",
    "approval.label": "Registration",
    "priority.label": "Priority",
    "starred.label": "Starred Only",
    
    // Options
    "option.all_categories": "All Categories",
    "option.all": "All",
    "priority.high": "High",
    "priority.medium": "Medium",
    "priority.low": "Low",
    
    "approval.approved": "Approved",
    "approval.pending_approval": "Pending",
    
    // Actions
    "action.export": "Export Data",
    "action.import": "Import Data",
    "action.reset": "Reset Data",
    
    // Table / List
    "list.title": "Attendees",
    "col.name_contact": "Name & Contact",
    "col.company": "Company",
    "col.status": "Neg. Status",
    "col.approval": "Reg. Status",
    "col.priority": "Priority",
    "col.notes": "Notes",
    "notes.placeholder": "Add negotiation notes...",
    
    // Messages
    "msg.confirm_reset": "Are you sure? This will clear all your notes and status updates and revert to the original list.",
    "msg.reset_success": "Data reset to original state",
    "msg.export_success": "Exported successfully!",
    "msg.import_success": "Imported {count} new attendees successfully!",
    "msg.import_error": "Failed to parse file. Please check format.",
    "msg.import_duplicate": "No new attendees found.",
  },
  zh: {
    // Header & Hero
    "app.title": "Pulse.AI",
    "ces.tool": "CES 2026 工具",
    "attendee.manager": "參加者名單管理",
    "hero.subtitle": "專為現場洽談設計的行動版追蹤工具",
    
    // Stats
    "stats.total": "總人數",
    "stats.ai_brands": "客戶/廠商",
    "stats.investors": "投資人",
    "stats.others": "其他",
    
    // Filters & Controls
    "filters.title": "篩選與設定",
    "filters.desc": "管理您的顯示畫面與數據",
    "controls.title": "控制面板",
    "search.placeholder": "搜尋姓名、公司...",
    "search.label": "搜尋",
    "category.label": "分類",
    "status.label": "洽談狀態",
    "approval.label": "報名核准",
    "priority.label": "優先級",
    "starred.label": "僅顯示星號",
    
    // Options
    "option.all_categories": "所有分類",
    "option.all": "全部",
    "priority.high": "高",
    "priority.medium": "中",
    "priority.low": "低",
    
    "approval.approved": "已核准",
    "approval.pending_approval": "待審核",
    
    // Actions
    "action.export": "匯出資料",
    "action.import": "匯入資料",
    "action.reset": "重置資料",
    
    // Table / List
    "list.title": "參加者列表",
    "col.name_contact": "姓名與聯絡資訊",
    "col.company": "公司",
    "col.status": "洽談狀態",
    "col.approval": "核准狀態",
    "col.priority": "優先級",
    "col.notes": "筆記",
    "notes.placeholder": "新增洽談筆記...",
    
    // Messages
    "msg.confirm_reset": "確定要重置嗎？這將會清除所有的筆記與狀態更新，並還原至原始名單。",
    "msg.reset_success": "資料已重置為原始狀態",
    "msg.export_success": "匯出成功！",
    "msg.import_success": "成功匯入 {count} 筆新名單！",
    "msg.import_error": "檔案解析失敗，請確認格式。",
    "msg.import_duplicate": "未發現新名單，所有資料皆已存在。",
  }
};

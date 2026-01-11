import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { 
  Download, 
  Search, 
  SlidersHorizontal, 
  Building2, 
  Briefcase, 
  ExternalLink, 
  Phone, 
  Mail, 
  Save, 
  RotateCcw,
  Menu,
  X,
  Languages,
  CheckCircle2,
  Clock,
  Star,
  Edit2,
  StickyNote,
  ChevronRight,
  Upload
} from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import rawData from "@/assets/attendees.json";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip as RechartsTooltip } from "recharts";
import heroBg from "@/assets/hero-bg.jpg";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { translations, type Language } from "@/lib/i18n";

// --- Types ---
type Attendee = {
  "分類": string;
  name: string;
  email: string;
  phone_number: string | number;
  "What company do you work for?": string;
  "What is your job title?": string;
  "What is your LinkedIn profile?": string;
  approval_status: string;
  created_at: string;
  ticket_name: string;
  "Country / Region": string;
  "洽談情況": string;
  "目標優先級": string;
  "notes"?: string;
  "is_starred"?: boolean; // New field
  [key: string]: any;
};

// --- Utils ---
const CATEGORY_COLORS: Record<string, string> = {
  "客戶/廠商": "var(--chart-3)", // Green
  "VC/投資人": "var(--chart-2)", // Magenta
  "其他": "var(--chart-4)", // Yellow
};

const CATEGORY_OPTIONS = ["客戶/廠商", "VC/投資人", "其他"];
const STATUS_OPTIONS = ["未開始", "洽談中", "已確認", "不感興趣"];
const PRIORITY_OPTIONS = ["高", "中", "低"];
const APPROVAL_OPTIONS = ["approved", "pending_approval"];

const STORAGE_KEY = "side-event-attendees-data-v2";
const LANG_STORAGE_KEY = "side-event-lang-pref";

// --- Classification Helper ---
const VC_KWS = ["capital", "venture", "vc", "fund", "invest", "partner", "equity", "angel", "創投", "投資", "基金"];
const AI_KWS = ["ai", "robot", "intelligen", "brain", "data", "tech", "lab", "gpt", "llm", "neural", "autom", "machine"];

const classifyAttendee = (company: string, title: string) => {
  const c = (company || "").toLowerCase();
  const t = (title || "").toLowerCase();
  
  if (VC_KWS.some(k => c.includes(k) || t.includes(k))) return "VC/投資人";
  if (AI_KWS.some(k => c.includes(k) || t.includes(k))) return "客戶/廠商";
  return "其他";
};

// --- CSV Parsing Helper ---
const parseCSV = (text: string) => {
  const lines = text.split(/\r\n|\n/);
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const result: any[] = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    // Handle quoted values correctly
    const row: string[] = [];
    let current = '';
    let inQuote = false;
    
    for (let char of lines[i]) {
      if (char === '"') {
        inQuote = !inQuote;
      } else if (char === ',' && !inQuote) {
        row.push(current.trim().replace(/^"|"$/g, ''));
        current = '';
      } else {
        current += char;
      }
    }
    row.push(current.trim().replace(/^"|"$/g, ''));

    if (row.length === headers.length) { // Basic validation
      const obj: any = {};
      headers.forEach((h, index) => {
        obj[h] = row[index];
      });
      result.push(obj);
    }
  }
  return result;
};

// --- Sorting Helper ---
const sortAttendees = (data: Attendee[]) => {
  return [...data].sort((a, b) => {
    const dateA = new Date(a.created_at || 0).getTime();
    const dateB = new Date(b.created_at || 0).getTime();
    return dateB - dateA; // Descending (Newest first)
  });
};

export default function Home() {
  // --- Language State ---
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return (saved === 'en' || saved === 'zh') ? saved : 'zh';
  });

  useEffect(() => {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  }, [lang]);

  const t = (key: keyof typeof translations['en']) => translations[lang][key] || key;

  // --- State with LocalStorage Initialization ---
  const [attendees, setAttendees] = useState<Attendee[]>(() => {
    let data: Attendee[] = [];
    const saved = localStorage.getItem(STORAGE_KEY);
    
    if (saved) {
      try {
        data = JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved data", e);
        data = (rawData as unknown as Attendee[]).map(a => ({ 
          ...a, 
          notes: a.notes || "",
          is_starred: a.is_starred || false
        }));
      }
    } else {
      data = (rawData as unknown as Attendee[]).map(a => ({ 
        ...a, 
        notes: a.notes || "",
        is_starred: a.is_starred || false
      }));
    }
    
    // Ensure default sort on load
    return sortAttendees(data);
  });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState("ALL");
  const [starFilter, setStarFilter] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  
  // Detail Sheet State
  const [selectedAttendeeIndex, setSelectedAttendeeIndex] = useState<number | null>(null);
  
  // File Input Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Persistence Effect ---
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attendees));
  }, [attendees]);

  // --- Filtering Logic ---
  const filteredData = useMemo(() => {
    return attendees.map((attendee, index) => ({ ...attendee, originalIndex: index })).filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item["What company do you work for?"].toLowerCase().includes(search.toLowerCase()) ||
        item["What is your job title?"].toLowerCase().includes(search.toLowerCase());
      
      const matchCategory = categoryFilter === "ALL" || item["分類"] === categoryFilter;
      const matchStatus = statusFilter === "ALL" || item["洽談情況"] === statusFilter;
      const matchPriority = priorityFilter === "ALL" || item["目標優先級"] === priorityFilter;
      const matchApproval = approvalFilter === "ALL" || item.approval_status === approvalFilter;
      const matchStar = !starFilter || item.is_starred;

      return matchSearch && matchCategory && matchStatus && matchPriority && matchApproval && matchStar;
    });
  }, [attendees, search, categoryFilter, statusFilter, priorityFilter, approvalFilter, starFilter]);

  // --- Stats Logic ---
  const stats = useMemo(() => {
    const total = filteredData.length;
    const byCategory = filteredData.reduce((acc, curr) => {
      acc[curr["分類"]] = (acc[curr["分類"]] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return { total, byCategory };
  }, [filteredData]);

  const pieData = Object.entries(stats.byCategory).map(([name, value]) => ({ name, value }));

  // --- Handlers ---
  const handleExport = () => {
    const headers = ["分類", "Name", "Company", "Title", "Email", "Phone", "LinkedIn", "Status", "Priority", "Approval", "Starred", "Notes"].join(",");
    const csvContent =
      "data:text/csv;charset=utf-8," +
      headers + "\n" +
      filteredData.map(e => {
        const row = [
          e["分類"],
          e.name,
          e["What company do you work for?"],
          e["What is your job title?"],
          e.email,
          e.phone_number,
          e["What is your LinkedIn profile?"],
          e["洽談情況"],
          e["目標優先級"],
          e.approval_status,
          e.is_starred ? "Yes" : "No",
          e.notes || ""
        ].map(v => `"${String(v).replace(/"/g, '""')}"`); 
        return row.join(",");
      }).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const date = new Date().toISOString().split('T')[0];
    link.setAttribute("download", `attendees_export_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    toast.success(t("msg.export_success"));
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const rows = parseCSV(text);
        
        let newCount = 0;
        const newAttendees = [...attendees];
        const existingEmails = new Set(attendees.map(a => a.email?.toLowerCase()));

        rows.forEach((row: any) => {
          // Normalize Keys (Handle both Raw Luma and our Export format)
          const email = row["Email"] || row["email"] || "";
          if (!email || existingEmails.has(email.toLowerCase())) return;

          const name = row["Name"] || row["name"] || "";
          const company = row["Company"] || row["What company do you work for?"] || "";
          const title = row["Title"] || row["What is your job title?"] || "";
          const phone = row["Phone"] || row["phone_number"] || "";
          const linkedin = row["LinkedIn"] || row["What is your LinkedIn profile?"] || "";
          const approval = row["Approval"] || row["approval_status"] || "pending_approval";
          const country = row["Country / Region"] || "";
          
          // Auto-classify if category missing
          let category = row["分類"] || row["Category"];
          if (!category) {
            category = classifyAttendee(company, title);
          }

          const newAttendee: Attendee = {
            "分類": category,
            name: name,
            email: email,
            phone_number: phone,
            "What company do you work for?": company,
            "What is your job title?": title,
            "What is your LinkedIn profile?": linkedin,
            approval_status: approval,
            created_at: new Date().toISOString(), // Use current time for import time sorting if needed, or row.created_at
            ticket_name: "Imported",
            "Country / Region": country,
            "洽談情況": "未開始",
            "目標優先級": "中",
            "notes": "",
            "is_starred": false
          };
          
          // If original has created_at, use it
          if (row["created_at"]) {
             newAttendee.created_at = row["created_at"];
          }

          newAttendees.push(newAttendee);
          existingEmails.add(email.toLowerCase());
          newCount++;
        });

        if (newCount > 0) {
          // Sort after import: Newest (Imported/Created) first
          setAttendees(sortAttendees(newAttendees));
          // @ts-ignore
          toast.success(t("msg.import_success").replace("{count}", newCount));
        } else {
          toast.info(t("msg.import_duplicate"));
        }
      } catch (err) {
        console.error(err);
        toast.error(t("msg.import_error"));
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = ""; // Reset input
      }
    };
    reader.readAsText(file);
  };

  const handleUpdateAttendee = (originalIndex: number, field: keyof Attendee, value: any) => {
    const newAttendees = [...attendees];
    newAttendees[originalIndex] = { ...newAttendees[originalIndex], [field]: value };
    setAttendees(newAttendees);
  };

  const handleToggleStar = (originalIndex: number) => {
    handleUpdateAttendee(originalIndex, "is_starred", !attendees[originalIndex].is_starred);
  };

  const handleResetData = () => {
    if (confirm(t("msg.confirm_reset"))) {
      localStorage.removeItem(STORAGE_KEY);
      const resetData = (rawData as unknown as Attendee[]).map(a => ({ ...a, notes: "", is_starred: false }));
      setAttendees(sortAttendees(resetData));
      toast.success(t("msg.reset_success"));
    }
  };

  const toggleLang = () => {
    setLang(l => l === 'en' ? 'zh' : 'en');
  };

  // --- Components ---
  const ApprovalBadge = ({ status }: { status: string }) => {
    const isApproved = status === 'approved';
    return (
      <div className={cn(
        "flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full w-fit",
        isApproved 
          ? "bg-green-500/10 text-green-400 border border-green-500/20" 
          : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
      )}>
        {isApproved ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
        {t(`approval.${status}` as any)}
      </div>
    );
  };

  const FilterSection = () => (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder={t("search.placeholder")} 
          className="pl-8 bg-background/50 border-white/10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      
      <div className="flex items-center justify-between bg-white/5 p-2 rounded-lg border border-white/10">
        <label className="text-sm font-medium flex items-center gap-2">
          <Star className={cn("h-4 w-4", starFilter ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground")} />
          {t("starred.label")}
        </label>
        <Switch 
          checked={starFilter} 
          onCheckedChange={setStarFilter}
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs text-muted-foreground font-semibold uppercase">{t("category.label")}</label>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("option.all_categories")}</SelectItem>
            <SelectItem value="客戶/廠商">{t("stats.ai_brands")}</SelectItem>
            <SelectItem value="VC/投資人">{t("stats.investors")}</SelectItem>
            <SelectItem value="其他">{t("stats.others")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <label className="text-xs text-muted-foreground font-semibold uppercase">{t("approval.label")}</label>
        <Select value={approvalFilter} onValueChange={setApprovalFilter}>
          <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("option.all")}</SelectItem>
            {APPROVAL_OPTIONS.map(o => (
              <SelectItem key={o} value={o}>{t(`approval.${o}` as any)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground font-semibold uppercase">{t("status.label")}</label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("option.all")}</SelectItem>
              {STATUS_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground font-semibold uppercase">{t("priority.label")}</label>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="bg-background/50 border-white/10"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("option.all")}</SelectItem>
              {PRIORITY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="pt-2 flex flex-col gap-2">
         {/* Hidden File Input */}
         <input 
           type="file" 
           accept=".csv" 
           ref={fileInputRef} 
           className="hidden" 
           onChange={handleImport}
         />
         
         <Button className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => fileInputRef.current?.click()}>
           <Upload className="h-4 w-4" /> {t("action.import")}
         </Button>

         <Button variant="outline" className="w-full gap-2" onClick={handleExport}>
           <Download className="h-4 w-4" /> {t("action.export")}
         </Button>
         <Button variant="ghost" className="w-full gap-2 text-muted-foreground hover:text-destructive text-xs" onClick={handleResetData}>
           <RotateCcw className="h-3 w-3" /> {t("action.reset")}
         </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pb-20 dark bg-background text-foreground">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-50 glass border-b border-white/10 p-4 flex items-center justify-between">
        <div className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
          Pulse<span className="text-primary">.AI</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleLang} className="text-muted-foreground">
             <span className="text-xs font-bold">{lang === 'en' ? 'EN' : '中'}</span>
          </Button>
          <Sheet open={showMobileFilters} onOpenChange={setShowMobileFilters}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon"><Menu className="h-5 w-5" /></Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-card border-l-white/10">
              <SheetHeader>
                <SheetTitle>{t("filters.title")}</SheetTitle>
                <SheetDescription>{t("filters.desc")}</SheetDescription>
              </SheetHeader>
              <div className="mt-6">
                <FilterSection />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Desktop Hero */}
      <div className="hidden lg:block relative h-[250px] w-full overflow-hidden mb-8 border-b border-white/10">
        <div className="absolute inset-0 bg-background/80 z-10" />
        <img 
          src={heroBg} 
          alt="Hero" 
          className="absolute inset-0 w-full h-full object-cover opacity-60 z-0"
        />
        <div className="relative z-20 container mx-auto h-full flex flex-col justify-center px-6">
          <div className="flex justify-between items-start">
            <div>
              <Badge className="w-fit mb-4 bg-primary/20 text-primary border-primary/50">{t("ces.tool")}</Badge>
              <h1 className="text-4xl font-bold">{t("attendee.manager")}</h1>
              <p className="text-muted-foreground mt-2">{t("hero.subtitle")}</p>
            </div>
            <Button variant="outline" size="sm" onClick={toggleLang} className="gap-2 bg-black/20 border-white/10 backdrop-blur-sm">
              <Languages className="h-4 w-4" />
              {lang === 'en' ? 'English' : '中文'}
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 lg:px-6 space-y-6 lg:space-y-8 pt-4 lg:pt-0">
        
        {/* Mobile Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4">
          <Card className="glass p-4 flex flex-col justify-center items-center">
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="text-xs text-muted-foreground">{t("stats.total")}</div>
          </Card>
          <Card className="glass p-4 flex flex-col justify-center items-center border-l-2" style={{ borderLeftColor: CATEGORY_COLORS["客戶/廠商"] }}>
            <div className="text-2xl font-bold">{stats.byCategory["客戶/廠商"] || 0}</div>
            <div className="text-xs text-muted-foreground">{t("stats.ai_brands")}</div>
          </Card>
          <Card className="glass p-4 flex flex-col justify-center items-center border-l-2" style={{ borderLeftColor: CATEGORY_COLORS["VC/投資人"] }}>
            <div className="text-2xl font-bold">{stats.byCategory["VC/投資人"] || 0}</div>
            <div className="text-xs text-muted-foreground">{t("stats.investors")}</div>
          </Card>
           <Card className="glass p-4 hidden md:flex flex-col justify-center items-center border-l-2" style={{ borderLeftColor: CATEGORY_COLORS["其他"] }}>
            <div className="text-2xl font-bold">{stats.byCategory["其他"] || 0}</div>
            <div className="text-xs text-muted-foreground">{t("stats.others")}</div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Sidebar Filters */}
          <div className="hidden lg:block lg:col-span-1">
             <Card className="glass sticky top-8">
               <CardHeader><CardTitle>{t("controls.title")}</CardTitle></CardHeader>
               <CardContent><FilterSection /></CardContent>
             </Card>
             <Card className="glass mt-4">
                <CardContent className="p-4 h-[200px]">
                   <ResponsiveContainer width="100%" height="100%">
                     <PieChart>
                       <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">
                         {pieData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || "#8884d8"} />
                         ))}
                       </Pie>
                       <RechartsTooltip contentStyle={{ backgroundColor: 'var(--popover)', borderColor: 'var(--border)', color: 'var(--foreground)' }} />
                     </PieChart>
                   </ResponsiveContainer>
                </CardContent>
             </Card>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-4">
            {/* Mobile Search Bar (Visible only on mobile) */}
            <div className="lg:hidden relative">
               <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
               <Input 
                  placeholder={t("search.placeholder")}
                  className="pl-9 bg-card border-white/10 h-10"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <Card className="glass overflow-hidden min-h-[500px]">
              <CardHeader className="pb-3 border-b border-white/5 flex flex-row justify-between items-center">
                <CardTitle>{t("list.title")}</CardTitle>
                <Badge variant="outline">{filteredData.length}</Badge>
              </CardHeader>
              <CardContent className="p-0">
                 {/* Mobile Card View */}
                 <div className="lg:hidden">
                    {filteredData.map((attendee) => (
                      <div key={attendee.originalIndex} className="p-4 border-b border-white/10 space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                               <div className="font-bold text-lg">{attendee.name}</div>
                               <button onClick={() => handleToggleStar(attendee.originalIndex)}>
                                 <Star className={cn("h-5 w-5", attendee.is_starred ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30")} />
                               </button>
                            </div>
                            <div className="text-sm text-primary font-medium">{attendee["What company do you work for?"]}</div>
                            <div className="text-xs text-muted-foreground">{attendee["What is your job title?"]}</div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <ApprovalBadge status={attendee.approval_status} />
                                {attendee["What is your LinkedIn profile?"] && (
                                   <a 
                                     href={attendee["What is your LinkedIn profile?"]} 
                                     target="_blank" 
                                     rel="noopener noreferrer"
                                     className="text-xs text-primary flex items-center gap-1 hover:underline w-fit"
                                   >
                                     LinkedIn <ExternalLink className="h-3 w-3" />
                                   </a>
                                 )}
                            </div>
                          </div>
                          <div onClick={e => e.stopPropagation()}>
                            <Select 
                                value={attendee["分類"]} 
                                onValueChange={(val) => handleUpdateAttendee(attendee.originalIndex, "分類", val)}
                            >
                                <SelectTrigger className="h-6 text-[10px] px-2 min-w-[80px] bg-transparent border-primary/30 text-primary">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CATEGORY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                                </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        {/* Quick Actions / Status */}
                        <div className="grid grid-cols-2 gap-2">
                           <Select 
                              value={attendee["洽談情況"]} 
                              onValueChange={(val) => handleUpdateAttendee(attendee.originalIndex, "洽談情況", val)}
                            >
                             <SelectTrigger className="h-8 text-xs bg-white/5 border-white/10">
                               <SelectValue />
                             </SelectTrigger>
                             <SelectContent>
                               {STATUS_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                             </SelectContent>
                           </Select>
                           <Select 
                              value={attendee["目標優先級"]} 
                              onValueChange={(val) => handleUpdateAttendee(attendee.originalIndex, "目標優先級", val)}
                            >
                             <SelectTrigger className="h-8 text-xs bg-white/5 border-white/10">
                               <SelectValue placeholder="Priority" />
                             </SelectTrigger>
                             <SelectContent>
                               {PRIORITY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                             </SelectContent>
                           </Select>
                        </div>

                        {/* Expandable Notes Section */}
                        <div className="bg-black/20 rounded-lg p-3 space-y-2">
                           <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                             <Phone className="h-3 w-3" /> {attendee.phone_number}
                             <span className="text-white/20">|</span>
                             <Mail className="h-3 w-3" /> {attendee.email && attendee.email.substring(0, 15)}...
                           </div>
                           <Textarea 
                             placeholder={t("notes.placeholder")}
                             className="min-h-[60px] text-sm bg-transparent border-white/10 resize-none focus-visible:ring-1"
                             value={attendee.notes || ""}
                             onChange={(e) => handleUpdateAttendee(attendee.originalIndex, "notes", e.target.value)}
                           />
                        </div>
                      </div>
                    ))}
                 </div>

                 {/* Desktop Table View */}
                 <div className="hidden lg:block overflow-x-auto">
                   <Table>
                     <TableHeader className="bg-white/5">
                       <TableRow className="border-white/10">
                         <TableHead className="w-[50px]"></TableHead>
                         <TableHead className="w-[180px]">{t("col.name_contact")}</TableHead>
                         <TableHead className="w-[200px]">{t("col.company")}</TableHead>
                         <TableHead className="w-[120px]">{t("col.approval")}</TableHead>
                         <TableHead className="w-[120px]">{t("col.status")}</TableHead>
                         <TableHead className="w-[100px]">{t("col.priority")}</TableHead>
                         <TableHead>{t("col.notes")}</TableHead>
                       </TableRow>
                     </TableHeader>
                     <TableBody>
                       {filteredData.map((attendee) => (
                         <TableRow 
                            key={attendee.originalIndex} 
                            className="hover:bg-white/5 border-white/10 group align-top cursor-pointer transition-colors"
                            onClick={(e) => {
                                // Prevent opening sheet if select or button was clicked
                                if ((e.target as HTMLElement).closest('button, [role="combobox"]')) return;
                                setSelectedAttendeeIndex(attendee.originalIndex);
                            }}
                         >
                           <TableCell className="text-center pt-4">
                             <button onClick={(e) => { e.stopPropagation(); handleToggleStar(attendee.originalIndex); }} className="hover:scale-110 transition-transform">
                                <Star className={cn("h-5 w-5", attendee.is_starred ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30 hover:text-muted-foreground")} />
                             </button>
                           </TableCell>
                           <TableCell>
                             <div className="font-bold">{attendee.name}</div>
                             <div className="text-xs text-muted-foreground mt-1 flex flex-col gap-0.5">
                               <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {attendee.phone_number}</span>
                               <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {attendee.email && attendee.email.substring(0, 15)}...</span>
                             </div>
                             <Badge variant="outline" className="mt-2 text-[10px]" style={{ color: CATEGORY_COLORS[attendee["分類"]] }}>
                               {attendee["分類"]}
                             </Badge>
                           </TableCell>
                           <TableCell>
                             <div className="font-medium text-sm">{attendee["What company do you work for?"]}</div>
                             <div className="text-xs text-muted-foreground">{attendee["What is your job title?"]}</div>
                             {attendee["What is your LinkedIn profile?"] && (
                               <a href={attendee["What is your LinkedIn profile?"]} target="_blank" className="text-xs text-primary flex items-center gap-1 mt-1 hover:underline" onClick={e => e.stopPropagation()}>
                                 LinkedIn <ExternalLink className="h-3 w-3" />
                               </a>
                             )}
                           </TableCell>
                           <TableCell>
                             <ApprovalBadge status={attendee.approval_status} />
                           </TableCell>
                           <TableCell>
                             <div onClick={e => e.stopPropagation()}>
                               <Select value={attendee["洽談情況"]} onValueChange={(val) => handleUpdateAttendee(attendee.originalIndex, "洽談情況", val)}>
                                <SelectTrigger className="h-8 text-xs bg-white/5"><SelectValue /></SelectTrigger>
                                <SelectContent>{STATUS_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                               </Select>
                             </div>
                           </TableCell>
                           <TableCell>
                             <div onClick={e => e.stopPropagation()}>
                               <Select value={attendee["目標優先級"]} onValueChange={(val) => handleUpdateAttendee(attendee.originalIndex, "目標優先級", val)}>
                                <SelectTrigger className="h-8 text-xs bg-white/5"><SelectValue /></SelectTrigger>
                                <SelectContent>{PRIORITY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                               </Select>
                             </div>
                           </TableCell>
                           <TableCell>
                             <div className="flex items-center gap-2 text-muted-foreground">
                                {attendee.notes ? (
                                    <>
                                        <StickyNote className="h-4 w-4 text-primary" />
                                        <span className="text-xs truncate max-w-[150px]">{attendee.notes}</span>
                                    </>
                                ) : (
                                    <span className="text-xs opacity-50 flex items-center gap-1 group-hover:opacity-100 transition-opacity">
                                        <Edit2 className="h-3 w-3" /> Add note
                                    </span>
                                )}
                             </div>
                           </TableCell>
                         </TableRow>
                       ))}
                     </TableBody>
                   </Table>
                 </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Details Sheet (Desktop & Tablet) */}
      <Sheet open={selectedAttendeeIndex !== null} onOpenChange={(open) => !open && setSelectedAttendeeIndex(null)}>
        <SheetContent className="w-[400px] sm:w-[540px] bg-card/95 backdrop-blur-xl border-l-white/10 p-0 overflow-y-auto">
            {selectedAttendeeIndex !== null && (
                <div className="h-full flex flex-col">
                    <div className="p-6 border-b border-white/10 pb-6 space-y-4">
                        <div className="flex items-start justify-between">
                            <div className="flex-1 mr-4">
                                <div className="mb-2">
                                    <Select 
                                        value={attendees[selectedAttendeeIndex]["分類"]} 
                                        onValueChange={(val) => handleUpdateAttendee(selectedAttendeeIndex, "分類", val)}
                                    >
                                        <SelectTrigger className="h-7 text-xs px-3 w-fit bg-transparent border-primary/30 text-primary hover:bg-primary/10">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {CATEGORY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <h2 className="text-2xl font-bold">{attendees[selectedAttendeeIndex].name}</h2>
                                <div className="flex items-center gap-2 mt-2">
                                    <button onClick={() => handleToggleStar(selectedAttendeeIndex)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-yellow-400 transition-colors">
                                        <Star className={cn("h-4 w-4", attendees[selectedAttendeeIndex].is_starred ? "fill-yellow-400 text-yellow-400" : "")} />
                                        {attendees[selectedAttendeeIndex].is_starred ? "Starred" : "Mark as Starred"}
                                    </button>
                                </div>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => setSelectedAttendeeIndex(null)}><X className="h-5 w-5" /></Button>
                        </div>
                        
                        <div className="space-y-1">
                            <div className="text-lg font-medium text-primary flex items-center gap-2">
                                <Building2 className="h-4 w-4" />
                                {attendees[selectedAttendeeIndex]["What company do you work for?"]}
                            </div>
                            <div className="text-base text-muted-foreground flex items-center gap-2">
                                <Briefcase className="h-4 w-4" />
                                {attendees[selectedAttendeeIndex]["What is your job title?"]}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4">
                            <div className="p-3 rounded-lg bg-white/5 space-y-1">
                                <span className="text-xs text-muted-foreground uppercase font-semibold">Status</span>
                                <Select value={attendees[selectedAttendeeIndex]["洽談情況"]} onValueChange={(val) => handleUpdateAttendee(selectedAttendeeIndex, "洽談情況", val)}>
                                    <SelectTrigger className="h-8 text-sm bg-transparent border-none p-0 focus:ring-0"><SelectValue /></SelectTrigger>
                                    <SelectContent>{STATUS_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="p-3 rounded-lg bg-white/5 space-y-1">
                                <span className="text-xs text-muted-foreground uppercase font-semibold">Priority</span>
                                <Select value={attendees[selectedAttendeeIndex]["目標優先級"]} onValueChange={(val) => handleUpdateAttendee(selectedAttendeeIndex, "目標優先級", val)}>
                                    <SelectTrigger className="h-8 text-sm bg-transparent border-none p-0 focus:ring-0"><SelectValue /></SelectTrigger>
                                    <SelectContent>{PRIORITY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 space-y-6 flex-1">
                        <div className="space-y-3">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Contact Info</h3>
                            <div className="space-y-3 text-sm">
                                <div className="flex items-center gap-3 p-3 rounded-md bg-white/5 hover:bg-white/10 transition-colors">
                                    <Mail className="h-4 w-4 text-primary" />
                                    <span className="select-all">{attendees[selectedAttendeeIndex].email || "N/A"}</span>
                                </div>
                                <div className="flex items-center gap-3 p-3 rounded-md bg-white/5 hover:bg-white/10 transition-colors">
                                    <Phone className="h-4 w-4 text-primary" />
                                    <span className="select-all">{attendees[selectedAttendeeIndex].phone_number || "N/A"}</span>
                                </div>
                                {attendees[selectedAttendeeIndex]["What is your LinkedIn profile?"] && (
                                    <a 
                                        href={attendees[selectedAttendeeIndex]["What is your LinkedIn profile?"]} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-3 p-3 rounded-md bg-white/5 hover:bg-white/10 transition-colors text-primary hover:underline"
                                    >
                                        <ExternalLink className="h-4 w-4" />
                                        View LinkedIn Profile
                                    </a>
                                )}
                            </div>
                        </div>

                        <div className="space-y-3 h-full flex flex-col">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                <StickyNote className="h-4 w-4" />
                                Negotiation Notes
                            </h3>
                            <Textarea 
                                placeholder="Type detailed notes here..." 
                                className="flex-1 min-h-[200px] text-base bg-white/5 border-white/10 resize-none p-4 leading-relaxed focus-visible:ring-primary/50"
                                value={attendees[selectedAttendeeIndex].notes || ""}
                                onChange={(e) => handleUpdateAttendee(selectedAttendeeIndex, "notes", e.target.value)}
                            />
                            <p className="text-xs text-muted-foreground text-right">
                                {attendees[selectedAttendeeIndex].notes?.length || 0} characters
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

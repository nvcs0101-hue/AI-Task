import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { Upload, FileText, Image, X, Loader2, Download, CheckCircle, AlertCircle, Edit3, Sun, TrendingUp, Zap, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { getGetBillHistoryQueryKey } from "@workspace/api-client-react";

interface ExtractedBillData {
  customerName?: string | null;
  consumerNumber?: string | null;
  address?: string | null;
  meterNumber?: string | null;
  billingMonth?: string | null;
  unitsConsumed?: number | null;
  connectedLoad?: number | null;
  tariffCategory?: string | null;
  billAmount?: number | null;
  ratePerUnit?: number | null;
  numberOfDays?: number | null;
  peakUnits?: number | null;
  offPeakUnits?: number | null;
  discom?: string | null;
  state?: string | null;
  notes?: string | null;
}

type Step = "upload" | "processing" | "review" | "done";

function calcSolar(data: ExtractedBillData) {
  const units = data.unitsConsumed ?? 0;
  const bill = data.billAmount ?? 0;
  const days = data.numberOfDays ?? 30;
  const daily = units / days;
  const systemSize = daily > 0 ? Math.ceil((daily / (5 * 0.8)) * 10) / 10 : 0;
  const solarGen = systemSize * 5 * 0.8 * 365;
  const annualUnits = units * 12;
  const coverage = annualUnits > 0 ? Math.min(100, Math.round((solarGen / annualUnits) * 100)) : 0;
  const annualSavings = Math.round(bill * 12 * (coverage / 100) * 0.9);
  const cost = Math.round(systemSize * 60000);
  const payback = annualSavings > 0 ? (cost / annualSavings).toFixed(1) : "N/A";
  return { systemSize, coverage, annualSavings, cost, payback };
}

const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_EXT = ".pdf,.jpg,.jpeg,.png,.webp";

function FieldRow({
  label,
  field,
  value,
  onChange,
  type = "text",
  unit,
}: {
  label: string;
  field: string;
  value: string | number | null | undefined;
  onChange: (field: string, val: string) => void;
  type?: string;
  unit?: string;
}) {
  return (
    <div className="grid grid-cols-[180px_1fr] items-center gap-3">
      <Label className="text-sm font-medium text-muted-foreground text-right pr-2">{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          type={type}
          value={value ?? ""}
          onChange={(e) => onChange(field, e.target.value)}
          className="h-8 text-sm"
          data-testid={`field-${field}`}
        />
        {unit && <span className="text-xs text-muted-foreground whitespace-nowrap">{unit}</span>}
      </div>
    </div>
  );
}

export default function Home() {
  const [step, setStep] = useState<Step>("upload");
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<ExtractedBillData | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [processingMsg, setProcessingMsg] = useState("Uploading your bill...");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleFile = useCallback((f: File) => {
    if (!ACCEPTED_TYPES.includes(f.type)) {
      toast({ title: "Invalid file type", description: "Please upload a PDF, JPG, PNG, or WEBP file.", variant: "destructive" });
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 20MB.", variant: "destructive" });
      return;
    }
    setFile(f);
  }, [toast]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  }, [handleFile]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  };

  const processFile = async () => {
    if (!file) return;
    setStep("processing");
    setProcessingMsg("Uploading your bill...");

    const msgs = [
      { delay: 800, msg: "Analyzing document with AI..." },
      { delay: 2500, msg: "Extracting consumption data..." },
      { delay: 4500, msg: "Identifying tariff structure..." },
      { delay: 6500, msg: "Calculating solar recommendation..." },
    ];
    const timers: ReturnType<typeof setTimeout>[] = [];
    msgs.forEach(({ delay, msg }) => {
      timers.push(setTimeout(() => setProcessingMsg(msg), delay));
    });

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/solar/extract-bill", { method: "POST", body: formData });
      timers.forEach(clearTimeout);

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Extraction failed");
      }

      const extracted: ExtractedBillData = await res.json();
      setData(extracted);
      setStep("review");
      queryClient.invalidateQueries({ queryKey: getGetBillHistoryQueryKey() });
    } catch (err) {
      timers.forEach(clearTimeout);
      toast({
        title: "Extraction failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
      setStep("upload");
    }
  };

  const handleFieldChange = (field: string, val: string) => {
    setData((prev) => {
      if (!prev) return prev;
      const numFields = ["unitsConsumed", "connectedLoad", "billAmount", "ratePerUnit", "numberOfDays", "peakUnits", "offPeakUnits"];
      return { ...prev, [field]: numFields.includes(field) ? (val === "" ? null : parseFloat(val)) : val };
    });
  };

  const downloadExcel = async () => {
    if (!data) return;
    setDownloading(true);
    try {
      const res = await fetch("/api/solar/generate-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to generate Excel");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `energybae-solar-report-${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStep("done");
      toast({ title: "Report downloaded", description: "Your Solar Load Calculator Excel report is ready." });
    } catch {
      toast({ title: "Download failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };

  const reset = () => {
    setStep("upload");
    setFile(null);
    setData(null);
    setDownloading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const solar = data ? calcSolar(data) : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center mb-10"
      >
        <h1 className="text-3xl font-bold text-foreground mb-2">Solar Load Calculator</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Upload your electricity bill and get an instant solar system recommendation with estimated savings and a filled Excel report.
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {/* ─── UPLOAD ─── */}
        {step === "upload" && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
          >
            <div className="max-w-xl mx-auto">
              {/* Drop Zone */}
              <div
                className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-200
                  ${dragging ? "border-primary bg-primary/5 scale-[1.01]" : "border-border hover:border-primary/50 hover:bg-muted/40"}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                data-testid="upload-dropzone"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_EXT}
                  className="hidden"
                  onChange={onFileChange}
                  data-testid="input-file"
                />
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${dragging ? "bg-primary text-white" : "bg-primary/10 text-primary"}`}>
                  <Upload className="w-8 h-8" />
                </div>
                {!file ? (
                  <div className="text-center">
                    <p className="font-semibold text-foreground mb-1">Drop your electricity bill here</p>
                    <p className="text-sm text-muted-foreground">or click to browse — PDF, JPG, PNG, WEBP supported</p>
                    <p className="text-xs text-muted-foreground mt-1">Max 20MB</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="flex items-center gap-2 mb-1">
                      {file.type === "application/pdf"
                        ? <FileText className="w-5 h-5 text-primary" />
                        : <Image className="w-5 h-5 text-primary" />}
                      <p className="font-medium text-foreground">{file.name}</p>
                    </div>
                    <p className="text-sm text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                )}
              </div>

              {file && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 flex gap-3"
                >
                  <Button
                    className="flex-1 h-11 text-base font-semibold"
                    onClick={processFile}
                    data-testid="button-analyze"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Analyze with AI
                  </Button>
                  <Button variant="outline" size="icon" className="h-11 w-11" onClick={reset} data-testid="button-clear">
                    <X className="w-4 h-4" />
                  </Button>
                </motion.div>
              )}

              {/* How it works */}
              <div className="mt-8 grid grid-cols-3 gap-4">
                {[
                  { icon: Upload, label: "Upload Bill", desc: "PDF or image of your MSEDCL / any electricity bill" },
                  { icon: Sun, label: "AI Extracts Data", desc: "Key fields extracted automatically in seconds" },
                  { icon: Download, label: "Download Report", desc: "Get a filled Excel with solar sizing & ROI" },
                ].map(({ icon: Icon, label, desc }) => (
                  <div key={label} className="text-center p-4 rounded-xl bg-card border border-border">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-2">
                      <Icon className="w-4.5 h-4.5 text-primary" />
                    </div>
                    <p className="text-xs font-semibold text-foreground mb-1">{label}</p>
                    <p className="text-[11px] text-muted-foreground leading-snug">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ─── PROCESSING ─── */}
        {step === "processing" && (
          <motion.div
            key="processing"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center justify-center py-24 gap-6"
          >
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Sun className="w-10 h-10 text-primary" />
              </div>
              <div className="absolute -top-1 -right-1">
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              </div>
            </div>
            <div className="text-center">
              <motion.p
                key={processingMsg}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-lg font-semibold text-foreground"
              >
                {processingMsg}
              </motion.p>
              <p className="text-sm text-muted-foreground mt-1">This may take a few seconds</p>
            </div>
            <div className="flex gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 rounded-full bg-primary"
                  animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* ─── REVIEW ─── */}
        {(step === "review" || step === "done") && data && (
          <motion.div
            key="review"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            {step === "done" && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 flex items-center gap-3 p-4 bg-secondary/10 border border-secondary/20 rounded-xl text-secondary"
              >
                <CheckCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm font-medium">Report downloaded successfully! Process another bill to continue.</span>
                <Button variant="outline" size="sm" onClick={reset} className="ml-auto" data-testid="button-new-bill">
                  New Bill
                </Button>
              </motion.div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Left: Extracted fields */}
              <div className="lg:col-span-3 space-y-5">
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base">Customer Information</CardTitle>
                        <CardDescription className="text-xs mt-0.5">Review and correct extracted data</CardDescription>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-primary font-medium">
                        <Edit3 className="w-3.5 h-3.5" />
                        Editable
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <FieldRow label="Customer Name" field="customerName" value={data.customerName} onChange={handleFieldChange} />
                    <FieldRow label="Consumer Number" field="consumerNumber" value={data.consumerNumber} onChange={handleFieldChange} />
                    <FieldRow label="Meter Number" field="meterNumber" value={data.meterNumber} onChange={handleFieldChange} />
                    <FieldRow label="Address" field="address" value={data.address} onChange={handleFieldChange} />
                    <FieldRow label="DISCOM" field="discom" value={data.discom} onChange={handleFieldChange} />
                    <FieldRow label="State" field="state" value={data.state} onChange={handleFieldChange} />
                    <FieldRow label="Tariff Category" field="tariffCategory" value={data.tariffCategory} onChange={handleFieldChange} />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Billing Data</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <FieldRow label="Billing Month" field="billingMonth" value={data.billingMonth} onChange={handleFieldChange} />
                    <FieldRow label="Units Consumed" field="unitsConsumed" value={data.unitsConsumed} onChange={handleFieldChange} type="number" unit="kWh" />
                    <FieldRow label="Connected Load" field="connectedLoad" value={data.connectedLoad} onChange={handleFieldChange} type="number" unit="kW" />
                    <FieldRow label="Bill Amount" field="billAmount" value={data.billAmount} onChange={handleFieldChange} type="number" unit="INR" />
                    <FieldRow label="Rate per Unit" field="ratePerUnit" value={data.ratePerUnit} onChange={handleFieldChange} type="number" unit="INR/kWh" />
                    <FieldRow label="Billing Days" field="numberOfDays" value={data.numberOfDays} onChange={handleFieldChange} type="number" unit="days" />
                    <FieldRow label="Peak Units" field="peakUnits" value={data.peakUnits} onChange={handleFieldChange} type="number" unit="kWh" />
                    <FieldRow label="Off-Peak Units" field="offPeakUnits" value={data.offPeakUnits} onChange={handleFieldChange} type="number" unit="kWh" />
                  </CardContent>
                </Card>

                {data.notes && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-800">{data.notes}</p>
                  </motion.div>
                )}
              </div>

              {/* Right: Solar Summary + Download */}
              <div className="lg:col-span-2 space-y-4">
                {solar && solar.systemSize > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.15 }}
                  >
                    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Sun className="w-4 h-4 text-primary" />
                          Solar Recommendation
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="text-center py-3 bg-white/70 rounded-xl border border-primary/15">
                          <p className="text-4xl font-bold text-primary">{solar.systemSize} kWp</p>
                          <p className="text-xs text-muted-foreground mt-1">Recommended System Size</p>
                        </div>
                        {[
                          { icon: Zap, label: "Solar Coverage", value: `${solar.coverage}%` },
                          { icon: TrendingUp, label: "Annual Savings", value: `₹${solar.annualSavings.toLocaleString("en-IN")}` },
                          { icon: Calendar, label: "System Cost (Est.)", value: `₹${solar.cost.toLocaleString("en-IN")}` },
                          { icon: Sun, label: "Payback Period", value: `${solar.payback} years` },
                        ].map(({ icon: Icon, label, value }) => (
                          <div key={label} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Icon className="w-3.5 h-3.5" />
                              {label}
                            </div>
                            <span className="text-sm font-semibold text-foreground">{value}</span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                <Card>
                  <CardContent className="pt-5 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs border-secondary/40 text-secondary">
                        {file?.name || "Uploaded bill"}
                      </Badge>
                    </div>
                    <Button
                      className="w-full h-11 text-base font-semibold"
                      onClick={downloadExcel}
                      disabled={downloading}
                      data-testid="button-download-excel"
                    >
                      {downloading ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating Report...</>
                      ) : (
                        <><Download className="w-4 h-4 mr-2" /> Download Excel Report</>
                      )}
                    </Button>
                    <Button variant="outline" className="w-full" onClick={reset} data-testid="button-process-another">
                      Process Another Bill
                    </Button>
                    <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
                      You can edit any extracted field before downloading. The Excel file includes customer data, billing analysis, and solar ROI calculations.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

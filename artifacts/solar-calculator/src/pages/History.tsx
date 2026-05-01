import { motion } from "framer-motion";
import { useGetBillHistory } from "@workspace/api-client-react";
import { Loader2, Clock, Sun, TrendingUp, Zap, FileDown, AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatCurrency(val: number | null | undefined) {
  if (val == null) return "—";
  return `₹${val.toLocaleString("en-IN")}`;
}

function formatUnit(val: number | null | undefined, unit: string) {
  if (val == null) return "—";
  return `${val.toLocaleString("en-IN")} ${unit}`;
}

interface BillRecord {
  id: number;
  customerName?: string | null;
  consumerNumber?: string | null;
  billingMonth?: string | null;
  unitsConsumed?: number | null;
  connectedLoad?: number | null;
  billAmount?: number | null;
  recommendedSystemSize?: number | null;
  estimatedAnnualSavings?: number | null;
  createdAt: string;
}

function HistoryCard({ record, index }: { record: BillRecord; index: number }) {
  const [redownloading, setRedownloading] = useState(false);
  const { toast } = useToast();

  const redownload = async () => {
    setRedownloading(true);
    try {
      const res = await fetch("/api/solar/generate-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `energybae-solar-${record.id}-${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Report downloaded" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    } finally {
      setRedownloading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.3 }}
      data-testid={`card-bill-${record.id}`}
    >
      <Card className="hover:shadow-md transition-shadow duration-200">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="font-semibold text-foreground text-base truncate">
                  {record.customerName || "Unknown Customer"}
                </span>
                {record.billingMonth && (
                  <Badge variant="outline" className="text-xs border-primary/30 text-primary shrink-0">
                    {record.billingMonth}
                  </Badge>
                )}
                {record.consumerNumber && (
                  <Badge variant="outline" className="text-xs text-muted-foreground shrink-0">
                    #{record.consumerNumber}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                {[
                  { icon: Zap, label: "Units Consumed", value: formatUnit(record.unitsConsumed, "kWh") },
                  { icon: Clock, label: "Bill Amount", value: formatCurrency(record.billAmount) },
                  { icon: Sun, label: "System Size", value: record.recommendedSystemSize ? `${record.recommendedSystemSize} kWp` : "—" },
                  { icon: TrendingUp, label: "Annual Savings", value: formatCurrency(record.estimatedAnnualSavings) },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-muted/40 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                      <Icon className="w-3 h-3" />
                      <span className="text-[10px] font-medium uppercase tracking-wide">{label}</span>
                    </div>
                    <span className="text-sm font-semibold text-foreground" data-testid={`text-${label.toLowerCase().replace(/ /g, "-")}-${record.id}`}>
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-end gap-2 shrink-0">
              <Button
                size="sm"
                onClick={redownload}
                disabled={redownloading}
                className="h-8 text-xs"
                data-testid={`button-redownload-${record.id}`}
              >
                {redownloading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <><FileDown className="w-3.5 h-3.5 mr-1" />Excel</>
                )}
              </Button>
              <span className="text-[11px] text-muted-foreground">{formatDate(record.createdAt)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function History() {
  const { data: records, isLoading, isError } = useGetBillHistory();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-foreground mb-1">Processing History</h1>
        <p className="text-muted-foreground text-sm">All previously analyzed electricity bills and their solar recommendations.</p>
      </motion.div>

      {isLoading && (
        <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading history...</span>
        </div>
      )}

      {isError && (
        <div className="flex items-center gap-3 py-12 justify-center text-destructive">
          <AlertCircle className="w-5 h-5" />
          <span>Failed to load history. Please refresh.</span>
        </div>
      )}

      {!isLoading && !isError && records && records.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center justify-center py-24 text-center gap-5"
        >
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sun className="w-10 h-10 text-primary" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground mb-1">No bills processed yet</p>
            <p className="text-sm text-muted-foreground max-w-xs">
              Analyze your first electricity bill to see your solar recommendation and get a filled Excel report.
            </p>
          </div>
          <Link href="/">
            <Button data-testid="button-go-upload">Analyze Your First Bill</Button>
          </Link>
        </motion.div>
      )}

      {!isLoading && !isError && records && records.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">{records.length} bill{records.length !== 1 ? "s" : ""} analyzed</p>
            <Link href="/">
              <Button size="sm" variant="outline" data-testid="button-analyze-new">
                Analyze New Bill
              </Button>
            </Link>
          </div>
          {records.map((record, i) => (
            <HistoryCard key={record.id} record={record as BillRecord} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

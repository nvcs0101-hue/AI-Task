import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { 
  Zap, 
  LayoutDashboard, 
  History as HistoryIcon, 
  Download, 
  Search, 
  FileText, 
  Calendar,
  Loader2,
  ChevronRight
} from "lucide-react";

import { useGetBillHistory } from "@workspace/api-client-react";
import { BillRecord } from "@workspace/api-client-react/src/generated/api.schemas";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function History() {
  const [searchTerm, setSearchTerm] = useState("");
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: history, isLoading, isError } = useGetBillHistory();

  const filteredHistory = history?.filter((record) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (record.customerName?.toLowerCase() || "").includes(searchLower) ||
      (record.consumerNumber?.toLowerCase() || "").includes(searchLower) ||
      (record.billingMonth?.toLowerCase() || "").includes(searchLower)
    );
  });

  const handleDownload = async (record: BillRecord) => {
    setDownloadingId(record.id);
    
    try {
      const response = await fetch('/api/solar/generate-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate Excel");
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Solar_Load_Report_${record.customerName ? record.customerName.replace(/\\s+/g, '_') : 'Customer'}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Success",
        description: "Excel report downloaded successfully.",
      });
      
    } catch (error) {
      console.error(error);
      toast({
        title: "Download Failed",
        description: "Could not generate the Excel file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-10 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <span className="font-semibold text-xl tracking-tight">Energybae</span>
            <span className="text-muted-foreground text-sm font-medium ml-2 hidden sm:inline-block border-l pl-2 border-border">
              Solar Load Calculator
            </span>
          </div>
          
          <nav className="flex items-center gap-4">
            <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline-block">Upload</span>
            </Link>
            <Link href="/history" className="text-sm font-medium text-foreground hover:text-primary transition-colors flex items-center gap-2">
              <HistoryIcon className="w-4 h-4" />
              <span className="hidden sm:inline-block">History</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Processing History</h1>
              <p className="text-muted-foreground mt-1">
                View previously extracted bills and download their load reports.
              </p>
            </div>
            
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search customers..." 
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <Card className="shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                  <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
                  <p>Loading history...</p>
                </div>
              ) : isError ? (
                <div className="flex flex-col items-center justify-center py-20 text-destructive">
                  <p>Failed to load history. Please try refreshing.</p>
                </div>
              ) : !history || history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                    <FileText className="w-8 h-8 text-primary/50" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">No history yet</h3>
                  <p className="text-muted-foreground max-w-md mb-6">
                    You haven't processed any electricity bills yet. Head over to the upload page to get started.
                  </p>
                  <Button asChild>
                    <Link href="/">Upload First Bill</Link>
                  </Button>
                </div>
              ) : filteredHistory?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <h3 className="text-lg font-medium mb-1">No matching records</h3>
                  <p className="text-muted-foreground">
                    Could not find any records matching "{searchTerm}".
                  </p>
                  <Button variant="link" onClick={() => setSearchTerm("")} className="mt-2">
                    Clear search
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Billing Month</TableHead>
                      <TableHead className="text-right">Consumption</TableHead>
                      <TableHead className="text-right">Rec. System</TableHead>
                      <TableHead className="text-right">Est. Savings</TableHead>
                      <TableHead className="text-center">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredHistory?.map((record) => (
                      <TableRow key={record.id} className="group">
                        <TableCell className="whitespace-nowrap">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(record.createdAt), "MMM d, yyyy")}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {record.customerName || "Unknown"}
                          {record.consumerNumber && (
                            <div className="text-xs text-muted-foreground font-normal">
                              #{record.consumerNumber}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-background">
                            {record.billingMonth || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {record.unitsConsumed ? (
                            <span>{record.unitsConsumed.toLocaleString()} <span className="text-xs text-muted-foreground">kWh</span></span>
                          ) : "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          {record.recommendedSystemSize ? (
                            <span className="font-semibold text-primary">{record.recommendedSystemSize.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">kW</span></span>
                          ) : "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          {record.estimatedAnnualSavings ? (
                            <span className="text-secondary">₹{record.estimatedAnnualSavings.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
                          ) : "-"}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-primary hover:text-primary hover:bg-primary/10"
                            onClick={() => handleDownload(record)}
                            disabled={downloadingId === record.id}
                          >
                            {downloadingId === record.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <Download className="w-4 h-4 mr-1" /> Report
                              </>
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
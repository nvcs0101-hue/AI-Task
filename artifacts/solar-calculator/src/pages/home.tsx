import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, File, FileText, Download, CheckCircle2, ChevronRight, Loader2, ArrowLeft, RefreshCcw, LayoutDashboard, History as HistoryIcon, User, MapPin, Zap, CalendarDays, DollarSign, Activity } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ExtractedBillData } from "@workspace/api-client-react/src/generated/api.schemas";
import { getGetBillHistoryQueryKey } from "@workspace/api-client-react";

// Form Schema
const billSchema = z.object({
  customerName: z.string().nullable().optional(),
  consumerNumber: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  meterNumber: z.string().nullable().optional(),
  billingMonth: z.string().nullable().optional(),
  unitsConsumed: z.coerce.number().nullable().optional(),
  connectedLoad: z.coerce.number().nullable().optional(),
  tariffCategory: z.string().nullable().optional(),
  billAmount: z.coerce.number().nullable().optional(),
  ratePerUnit: z.coerce.number().nullable().optional(),
  numberOfDays: z.coerce.number().nullable().optional(),
  peakUnits: z.coerce.number().nullable().optional(),
  offPeakUnits: z.coerce.number().nullable().optional(),
  discom: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

type BillFormValues = z.infer<typeof billSchema>;

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "extracting" | "review" | "generating" | "success">("idle");
  const [extractedData, setExtractedData] = useState<ExtractedBillData | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const form = useForm<BillFormValues>({
    resolver: zodResolver(billSchema),
    defaultValues: {
      customerName: "",
      consumerNumber: "",
      address: "",
      meterNumber: "",
      billingMonth: "",
      unitsConsumed: 0,
      connectedLoad: 0,
      tariffCategory: "",
      billAmount: 0,
      ratePerUnit: 0,
      numberOfDays: 0,
      peakUnits: 0,
      offPeakUnits: 0,
      discom: "",
      state: "",
      notes: "",
    },
  });

  // Watch for derived calculations
  const unitsConsumed = form.watch("unitsConsumed") || 0;
  const billAmount = form.watch("billAmount") || 0;
  
  // Calculate recommended system size (kW) = unitsConsumed / 25 / 30
  const recommendedSize = unitsConsumed > 0 ? (unitsConsumed / 25 / 30).toFixed(2) : "0.00";
  
  // Calculate estimated annual savings (INR) = billAmount * 12 * 0.8
  const estimatedSavings = billAmount > 0 ? (billAmount * 12 * 0.8).toLocaleString("en-IN", { maximumFractionDigits: 0 }) : "0";

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile);
    }
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  }, []);

  const validateAndSetFile = (selectedFile: File) => {
    const validTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(selectedFile.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF or an image (JPG, PNG, WebP).",
        variant: "destructive",
      });
      return;
    }
    
    // 10MB limit
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 10MB.",
        variant: "destructive",
      });
      return;
    }
    
    setFile(selectedFile);
    setStatus("idle");
  };

  const handleProcessFile = async () => {
    if (!file) return;
    
    setStatus("extracting");
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/solar/extract-bill', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error("Failed to process bill");
      }
      
      const data = await response.json();
      setExtractedData(data);
      
      // Update form with extracted data
      form.reset({
        customerName: data.customerName || "",
        consumerNumber: data.consumerNumber || "",
        address: data.address || "",
        meterNumber: data.meterNumber || "",
        billingMonth: data.billingMonth || "",
        unitsConsumed: data.unitsConsumed || 0,
        connectedLoad: data.connectedLoad || 0,
        tariffCategory: data.tariffCategory || "",
        billAmount: data.billAmount || 0,
        ratePerUnit: data.ratePerUnit || 0,
        numberOfDays: data.numberOfDays || 0,
        peakUnits: data.peakUnits || 0,
        offPeakUnits: data.offPeakUnits || 0,
        discom: data.discom || "",
        state: data.state || "",
        notes: data.notes || "",
      });
      
      setStatus("review");
      
      // Invalidate history cache
      queryClient.invalidateQueries({ queryKey: getGetBillHistoryQueryKey() });
      
    } catch (error) {
      console.error(error);
      toast({
        title: "Extraction Failed",
        description: "Could not analyze the bill. Please try again or enter details manually.",
        variant: "destructive",
      });
      setStatus("idle");
    }
  };

  const handleGenerateExcel = async (values: BillFormValues) => {
    setStatus("generating");
    
    try {
      const response = await fetch('/api/solar/generate-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate Excel");
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Solar_Load_Report_${values.customerName ? values.customerName.replace(/\\s+/g, '_') : 'Customer'}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setStatus("success");
      toast({
        title: "Success",
        description: "Excel report downloaded successfully.",
      });
      
    } catch (error) {
      console.error(error);
      toast({
        title: "Generation Failed",
        description: "Could not generate the Excel file. Please try again.",
        variant: "destructive",
      });
      setStatus("review");
    }
  };

  const handleReset = () => {
    setFile(null);
    setExtractedData(null);
    setStatus("idle");
    form.reset();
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
            <Link href="/" className="text-sm font-medium text-foreground hover:text-primary transition-colors flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline-block">Upload</span>
            </Link>
            <Link href="/history" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-2">
              <HistoryIcon className="w-4 h-4" />
              <span className="hidden sm:inline-block">History</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <AnimatePresence mode="wait">
          
          {/* STATE: Upload & Extracting */}
          {(status === "idle" || status === "extracting") && (
            <motion.div
              key="upload-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center max-w-2xl mx-auto w-full pt-12"
            >
              <div className="text-center mb-10">
                <h1 className="text-4xl font-bold tracking-tight mb-4 text-foreground">
                  Automate Your Solar Calculations
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg mx-auto">
                  Upload an electricity bill. Our AI will extract the key data instantly and generate a professional load calculation report.
                </p>
              </div>

              <Card className="w-full shadow-lg border-primary/10 overflow-hidden">
                <CardContent className="p-0">
                  {status === "idle" ? (
                    <div
                      className={\`relative flex flex-col items-center justify-center p-12 transition-all duration-200 border-2 border-dashed m-4 rounded-xl bg-card \${
                        isDragging 
                          ? "border-primary bg-primary/5 scale-[1.02]" 
                          : file 
                            ? "border-secondary/50 bg-secondary/5" 
                            : "border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/50"
                      }\`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                    >
                      <input
                        type="file"
                        id="bill-upload"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                        onChange={handleFileChange}
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        disabled={status !== "idle"}
                        data-testid="input-file-upload"
                      />
                      
                      {!file ? (
                        <>
                          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
                            <UploadCloud className="w-8 h-8" />
                          </div>
                          <h3 className="text-xl font-semibold mb-2">Drag & Drop Electricity Bill</h3>
                          <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
                            Supports PDF, JPG, PNG up to 10MB. Make sure the text is clearly visible.
                          </p>
                          <Button variant="secondary" className="pointer-events-none">
                            Browse Files
                          </Button>
                        </>
                      ) : (
                        <>
                          <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mb-6 text-secondary">
                            <FileText className="w-8 h-8" />
                          </div>
                          <h3 className="text-xl font-semibold mb-2 text-foreground">{file.name}</h3>
                          <p className="text-sm text-muted-foreground mb-6">
                            {(file.size / 1024 / 1024).toFixed(2)} MB • {file.type.split('/')[1].toUpperCase()}
                          </p>
                          <div className="flex gap-3 z-10">
                            <Button 
                              variant="outline" 
                              onClick={(e) => { e.stopPropagation(); setFile(null); }}
                              className="relative z-20"
                            >
                              Remove
                            </Button>
                            <Button 
                              onClick={(e) => { e.stopPropagation(); handleProcessFile(); }}
                              className="relative z-20"
                              data-testid="button-process-file"
                            >
                              Extract Data <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-16 m-4 rounded-xl bg-card border">
                      <div className="relative mb-8">
                        <div className="w-20 h-20 border-4 border-primary/20 rounded-full"></div>
                        <div className="w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin absolute inset-0"></div>
                        <div className="absolute inset-0 flex items-center justify-center text-primary">
                          <Zap className="w-8 h-8 fill-current opacity-50" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-semibold mb-3">Analyzing your bill with AI...</h3>
                      <p className="text-muted-foreground text-center max-w-md">
                        Reading {file?.name}. Extracting customer details, consumption history, and tariff information.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* STATE: Review & Generate */}
          {(status === "review" || status === "generating" || status === "success") && (
            <motion.div
              key="review-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, type: "spring", bounce: 0.2 }}
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight mb-2">Review Extracted Data</h2>
                  <p className="text-muted-foreground">
                    Verify the AI-extracted information before generating the load report.
                  </p>
                </div>
                <Button variant="ghost" onClick={handleReset} className="gap-2">
                  <RefreshCcw className="w-4 h-4" /> Start Over
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Form Section */}
                <div className="lg:col-span-2">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleGenerateExcel)} className="space-y-6" id="review-form">
                      
                      <div className="space-y-6">
                        {/* Customer Info Card */}
                        <Card className="shadow-sm">
                          <CardHeader className="pb-4 border-b bg-muted/20">
                            <CardTitle className="text-lg flex items-center gap-2">
                              <User className="w-5 h-5 text-primary" /> Customer Details
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="customerName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Customer Name</FormLabel>
                                  <FormControl>
                                    <Input {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="consumerNumber"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Consumer/Account Number</FormLabel>
                                  <FormControl>
                                    <Input {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="address"
                              render={({ field }) => (
                                <FormItem className="md:col-span-2">
                                  <FormLabel>Service Address</FormLabel>
                                  <FormControl>
                                    <Input {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="state"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>State</FormLabel>
                                  <FormControl>
                                    <Input {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="discom"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>DISCOM (Provider)</FormLabel>
                                  <FormControl>
                                    <Input {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </CardContent>
                        </Card>

                        {/* Consumption Data Card */}
                        <Card className="shadow-sm">
                          <CardHeader className="pb-4 border-b bg-muted/20">
                            <CardTitle className="text-lg flex items-center gap-2">
                              <Activity className="w-5 h-5 text-primary" /> Consumption & Tariff
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField
                              control={form.control}
                              name="billingMonth"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Billing Month</FormLabel>
                                  <FormControl>
                                    <Input {...field} value={field.value || ""} placeholder="e.g. Mar 2025" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="unitsConsumed"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Total Units (kWh)</FormLabel>
                                  <FormControl>
                                    <Input type="number" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="connectedLoad"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Connected Load (kW)</FormLabel>
                                  <FormControl>
                                    <Input type="number" step="0.01" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="tariffCategory"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Tariff Category</FormLabel>
                                  <FormControl>
                                    <Input {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="billAmount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Bill Amount (INR)</FormLabel>
                                  <FormControl>
                                    <Input type="number" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="ratePerUnit"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Rate/Unit (INR)</FormLabel>
                                  <FormControl>
                                    <Input type="number" step="0.01" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </CardContent>
                        </Card>
                      </div>
                    </form>
                  </Form>
                </div>

                {/* Sidebar / Summary Section */}
                <div className="lg:col-span-1 space-y-6">
                  {/* Calculations Card */}
                  <Card className="shadow-md border-primary/20 bg-primary/5">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg">Derived Calculations</CardTitle>
                      <CardDescription>Based on extracted {unitsConsumed} kWh consumption.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="bg-background rounded-lg p-4 border shadow-sm">
                        <div className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-primary" /> Recommended System Size
                        </div>
                        <div className="text-3xl font-bold text-foreground">
                          {recommendedSize} <span className="text-lg font-normal text-muted-foreground">kW</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          Formula: Units / 25 days / 30% yield
                        </div>
                      </div>

                      <div className="bg-background rounded-lg p-4 border shadow-sm">
                        <div className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-secondary" /> Est. Annual Savings
                        </div>
                        <div className="text-3xl font-bold text-secondary">
                          ₹{estimatedSavings}
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          Formula: Monthly Bill × 12 × 80% offset
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Action Card */}
                  <Card className="shadow-lg border-primary/30">
                    <CardContent className="p-6">
                      {status === "success" ? (
                        <div className="flex flex-col items-center justify-center text-center space-y-4 py-4">
                          <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-8 h-8 text-secondary" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold">Report Generated</h3>
                            <p className="text-muted-foreground text-sm mt-1">
                              Your Excel file has been downloaded.
                            </p>
                          </div>
                          <div className="flex gap-3 w-full mt-4">
                            <Button variant="outline" className="w-full" onClick={handleReset}>
                              New Bill
                            </Button>
                            <Button className="w-full" asChild>
                              <Link href="/history">View History</Link>
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground text-center">
                            Ready to create the client presentation?
                          </p>
                          <Button 
                            type="submit" 
                            form="review-form"
                            size="lg" 
                            className="w-full text-base"
                            disabled={status === "generating"}
                            data-testid="button-generate-excel"
                          >
                            {status === "generating" ? (
                              <>
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Generating...
                              </>
                            ) : (
                              <>
                                <Download className="w-5 h-5 mr-2" /> Generate Excel Report
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
                
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
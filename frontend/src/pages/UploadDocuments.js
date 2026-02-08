import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileHeart, Upload, FileText, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function UploadDocuments() {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [docType, setDocType] = useState("eob");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFiles(Array.from(e.dataTransfer.files));
    }
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error("Please select a file to upload");
      return;
    }

    setUploading(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("doc_type", docType);

        await axios.post(`${API}/documents/upload?doc_type=${docType}`, formData, {
          withCredentials: true,
          headers: {
            "Content-Type": "multipart/form-data"
          }
        });
      }

      toast.success(`${files.length} document(s) uploaded successfully! AI is processing...`);
      setFiles([]);
      
      // Navigate to dashboard to see updated data
      setTimeout(() => {
        navigate("/patient/dashboard", { replace: true });
      }, 1500);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 py-4">
            <Button
              data-testid="back-btn"
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <FileHeart className="w-8 h-8 text-secondary" />
              <span className="text-2xl font-heading font-bold text-primary">Upload Documents</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl border border-border shadow-sm p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-heading font-bold text-primary mb-2">Upload Your Documents</h1>
            <p className="text-base text-muted-foreground">
              Upload your EOBs, medical bills, or remittance advice. Our AI will extract and analyze the information.
            </p>
          </div>

          {/* Document Type Selector */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-primary mb-2">Document Type</label>
            <Select value={docType} onValueChange={setDocType}>
              <SelectTrigger data-testid="doc-type-select" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="eob">Explanation of Benefits (EOB)</SelectItem>
                <SelectItem value="bill">Medical Bill</SelectItem>
                <SelectItem value="remittance">Remittance Advice</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Drag & Drop Zone */}
          <div
            data-testid="drop-zone"
            className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-colors ${
              dragActive
                ? "border-secondary bg-secondary/5"
                : "border-border hover:border-secondary/50 hover:bg-slate-50/50"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              data-testid="file-input"
              type="file"
              id="file-upload"
              className="hidden"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <Upload className="w-16 h-16 mx-auto mb-4 text-secondary" />
              <p className="text-lg font-medium text-primary mb-2">
                {files.length > 0 ? `${files.length} file(s) selected` : "Drop files here or click to browse"}
              </p>
              <p className="text-sm text-muted-foreground">
                Supports PDF, JPG, PNG, WEBP
              </p>
            </label>
          </div>

          {/* Selected Files List */}
          {files.length > 0 && (
            <div className="mt-6 space-y-2">
              <p className="text-sm font-medium text-primary mb-3">Selected Files:</p>
              {files.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 border border-border rounded-lg bg-slate-50/50"
                >
                  <FileText className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-sm text-primary flex-1 truncate">{file.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(0)} KB
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Upload Button */}
          <div className="mt-8 flex gap-3">
            <Button
              data-testid="upload-btn"
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 h-12 rounded-full font-medium"
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
            >
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                  Uploading & Processing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload {files.length > 0 ? `${files.length} Document${files.length > 1 ? 's' : ''}` : 'Documents'}
                </>
              )}
            </Button>
            <Button
              data-testid="cancel-btn"
              variant="outline"
              className="h-12 px-8 rounded-full"
              onClick={() => navigate(-1)}
              disabled={uploading}
            >
              Cancel
            </Button>
          </div>

          {/* Info Section */}
          <div className="mt-8 p-4 bg-secondary/5 border border-secondary/20 rounded-xl">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-primary">What happens after upload?</p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• AI OCR extracts billing information (patient, provider, amounts, codes)</li>
                  <li>• Reconciliation engine matches line items across documents</li>
                  <li>• Discrepancies are flagged for review</li>
                  <li>• You'll receive notifications about important findings</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
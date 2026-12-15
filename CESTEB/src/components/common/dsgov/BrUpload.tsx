import React from "react";
import { BrUpload as SerproBrUpload } from "@govbr-ds/webcomponents-react";

export interface BrUploadProps {
  id: string;
  label?: string;
  accept?: string;
  multiple?: boolean;
  maxFileSize?: number;
  disabled?: boolean;
  onFilesChange?: (files: FileList | null) => void;
  className?: string;
}

/**
 * BrUpload - Componente de Upload de Arquivos Oficial do DSGov
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/upload?tab=visao-geral
 */
export const BrUpload: React.FC<BrUploadProps> = ({
  id,
  label = "Envio de arquivo",
  accept = ".csv,.xlsx,.xls",
  multiple = false,
  maxFileSize = 20971520, // 20MB
  disabled = false,
  onFilesChange,
  className = "",
}) => {
  return (
    <div className={`dsgov-upload-container ${className}`}>
      <SerproBrUpload
        customId={id}
        label={label}
        accept={accept}
        multiple={multiple}
        maxFileSize={maxFileSize}
        disabled={disabled}
        onSelectedFilesChange={(e: any) => {
          if (onFilesChange) {
            onFilesChange(e.detail?.files || e.target?.files || null);
          }
        }}
      />
    </div>
  );
};

export default BrUpload;

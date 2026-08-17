// components/PageContentEditor/DynamicField.tsx
import React, { useState, useCallback } from 'react';
import {
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  IconButton,
  Box,
  Typography,
  Chip,
  CircularProgress,
} from '@mui/material';
import {
  Image as ImageIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Upload as UploadIcon,
  Clear as ClearIcon,
} from '@mui/icons-material';
import { pageContentService } from './pageService';
import RichTextEditor from '../components/TextEditor';
// import ReactQuill from 'react-quill';
// import 'react-quill/dist/quill.snow.css';

interface DynamicFieldProps {
  field: any;
  value: any;
  onChange: (fieldName: string, value: any) => void;
  onRemove?: () => void;
  isRepeaterItem?: boolean;
  errors?: Record<string, string>;
  disabled?: boolean;
}

export const DynamicField: React.FC<DynamicFieldProps> = ({
  field,
  value,
  onChange,
  onRemove,
  isRepeaterItem = false,
  errors = {},
  disabled = false,
}) => {
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>(value || '');

  const handleChange = (newValue: any) => {
    onChange(field.name, newValue);
    if (field.type === 'image' && newValue) {
      setPreviewUrl(newValue);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const response = await pageContentService.uploadImage(file, 'page-content');
      if (response.success) {
        handleChange(response.data.url);
      }
    } catch (error: any) {
      console.error('Image upload failed:', error);
      alert(error?.message || 'Failed to upload image');
    } finally {
      setUploading(false);
      // Reset input
      event.target.value = '';
    }
  };

  const handleRemoveImage = () => {
    handleChange('');
    setPreviewUrl('');
  };

  const renderField = () => {
    const error = errors[field.name];
    const commonProps = {
      label: field.label,
      value: value || '',
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => handleChange(e.target.value),
      error: !!error,
      helperText: error || field.helperText,
      disabled,
      placeholder: field.placeholder,
      required: field.required,
      fullWidth: true,
      variant: 'outlined' as const,
      size: 'small' as const,
    };

    switch (field.type) {
      case 'text':
      case 'number':
        return (
          <TextField
            {...commonProps}
            type={field.type === 'number' ? 'number' : 'text'}
            inputProps={field.type === 'number' ? { min: 0, step: 'any' } : {}}
          />
        );

      case 'textarea':
        return (
          <TextField
            {...commonProps}
            multiline
            rows={4}
          />
        );

      case 'richtext':
        return (
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ mb: 0.5, display: 'block' }}>
              {field.label} {field.required && <span style={{ color: 'red' }}>*</span>}
            </Typography>
            <RichTextEditor
              initialValue={value || ''}
              onChange={handleChange}
              
            />
            {error && <FormHelperText error>{error}</FormHelperText>}
          </Box>
        );

      case 'select':
        return (
          <FormControl fullWidth error={!!error} size="small">
            <InputLabel>{field.label}{field.required && ' *'}</InputLabel>
            <Select
              value={value || ''}
              onChange={(e) => handleChange(e.target.value)}
              label={`${field.label}${field.required ? ' *' : ''}`}
              disabled={disabled}
            >
              <MenuItem value="">Select {field.label}</MenuItem>
              {field.options?.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
            {error && <FormHelperText>{error}</FormHelperText>}
            {field.helperText && !error && <FormHelperText>{field.helperText}</FormHelperText>}
          </FormControl>
        );

      case 'checkbox':
        return (
          <TextField
            {...commonProps}
            type="checkbox"
            InputProps={{
              ...commonProps.InputProps,
              inputProps: { ...commonProps.inputProps, type: 'checkbox' }
            }}
          />
        );

      case 'image':
        return (
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block' }}>
              {field.label} {field.required && <span style={{ color: 'red' }}>*</span>}
            </Typography>
            
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {/* Upload Button */}
              <Box>
                <input
                  accept="image/*"
                  id={`image-upload-${field.name}`}
                  type="file"
                  hidden
                  onChange={handleImageUpload}
                  disabled={disabled || uploading}
                />
                <label htmlFor={`image-upload-${field.name}`}>
                  <IconButton
                    component="span"
                    color="primary"
                    disabled={disabled || uploading}
                    sx={{
                      border: '2px dashed',
                      borderColor: 'primary.main',
                      width: 100,
                      height: 100,
                      '&:hover': { borderColor: 'primary.dark', bgcolor: 'action.hover' }
                    }}
                  >
                    {uploading ? (
                      <CircularProgress size={24} />
                    ) : previewUrl ? (
                      <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 4 }} />
                    ) : (
                      <Box sx={{ textAlign: 'center' }}>
                        <UploadIcon sx={{ fontSize: 30, mb: 0.5 }} />
                        <Typography variant="caption">Upload</Typography>
                      </Box>
                    )}
                  </IconButton>
                </label>
              </Box>

              {/* Preview & Actions */}
              {previewUrl && (
                <Box sx={{ position: 'relative' }}>
                  <img
                    src={previewUrl}
                    alt="Preview"
                    style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 4 }}
                  />
                  {!disabled && (
                    <IconButton
                      size="small"
                      onClick={handleRemoveImage}
                      sx={{
                        position: 'absolute',
                        top: -8,
                        right: -8,
                        bgcolor: 'error.main',
                        color: 'white',
                        '&:hover': { bgcolor: 'error.dark' }
                      }}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              )}
            </Box>
            
            {error && <FormHelperText error>{error}</FormHelperText>}
            {field.helperText && !error && (
              <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block' }}>
                {field.helperText}
              </Typography>
            )}
          </Box>
        );

      case 'repeater':
        // Repeater fields are handled by the parent component
        return null;

      default:
        return <TextField {...commonProps} />;
    }
  };

  return (
    <Box sx={{ 
      mb: isRepeaterItem ? 2 : 3, 
      p: isRepeaterItem ? 2 : 0,
      bgcolor: isRepeaterItem ? 'action.hover' : 'transparent',
      borderRadius: isRepeaterItem ? 1 : 0,
      position: 'relative'
    }}>
      {isRepeaterItem && onRemove && (
        <IconButton
          size="small"
          onClick={onRemove}
          disabled={disabled}
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            color: 'error.main',
            bgcolor: 'error.light',
            '&:hover': { bgcolor: 'error.main', color: 'white' }
          }}
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      )}
      
      {renderField()}
    </Box>
  );
};
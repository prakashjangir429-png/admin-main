// components/PageContentEditor/PageContentEditor.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Snackbar,
  Stepper,
  Step,
  StepLabel,
  Tabs,
  Tab,
  Divider,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Save as SaveIcon,
  Preview as PreviewIcon,
  ArrowBack as ArrowBackIcon,
  Settings as SettingsIcon,
  Settings as SeoIcon,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'react-toastify';
import { DynamicField } from './DynamicFiels';
import { RepeaterSection } from './repeaterSection';
import { pageContentService } from './pageService';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <Box role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </Box>
  );
}

export default function PageContentEditor() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;

  // State
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [schema, setSchema] = useState<any | null>(null);
  const [selectedPageType, setSelectedPageType] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as const });

  const [formData, setFormData] = useState<any>({
    name: '',
    pageType: '',
    status: 'draft',
    sections: {},
    seo: {},
  });

  const [errors, setErrors] = useState<Record<string, any>>({});

  // Load schema and data
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load schema
        const schemaData = await pageContentService.getSchema();
        setSchema(schemaData);
        
        // If editing, load content
        if (isEdit && id) {
          const response = await pageContentService.getById(id);
          if (response.success) {
            const content = response.data;
            setFormData(content);
            
            // Set selected page type
            const pageType = schemaData.pageTypes.find(pt => pt.type === content.pageType);
            if (pageType) {
              setSelectedPageType(pageType);
            }
          }
        }
      } catch (error: any) {
        console.error('Error loading data:', error);
        toast.error(error?.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, isEdit]);

  // Handle page type change
  const handlePageTypeChange = (pageTypeValue: string) => {
    const pageType = schema?.pageTypes.find(pt => pt.type === pageTypeValue);
    if (pageType) {
      setSelectedPageType(pageType);
      setFormData(prev => ({
        ...prev,
        pageType: pageTypeValue,
        // Reset sections for new page type but keep meta fields
        sections: {},
      }));
      setErrors({});
    }
  };

  // Handle section field change
  const handleSectionChange = useCallback((sectionKey: string, field: string, value: any) => {
    setFormData(prev => {
      const currentSection = prev.sections[sectionKey];
      
      // Check if section is a repeater (array) or single object
      if (Array.isArray(currentSection)) {
        // This shouldn't happen for non-repeater fields, but handle gracefully
        return prev;
      }
      
      return {
        ...prev,
        sections: {
          ...prev.sections,
          [sectionKey]: {
            ...(currentSection || {}),
            [field]: value,
          },
        },
      };
    });
    
    // Clear error for this field
    if (errors[sectionKey]?.[field]) {
      setErrors(prev => ({
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          [field]: undefined,
        },
      }));
    }
  }, [errors]);

  // Handle repeater section change
  const handleRepeaterChange = useCallback((sectionKey: string, items: any[]) => {
    setFormData(prev => ({
      ...prev,
      sections: {
        ...prev.sections,
        [sectionKey]: items,
      },
    }));
  }, []);

  // Handle meta field change
  const handleMetaChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle SEO change
  const handleSeoChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      seo: {
        ...(prev.seo || {}),
        [field]: value,
      },
    }));
  };

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, any> = {};
    let isValid = true;

    // Required meta fields
    if (!formData.name?.trim()) {
      newErrors.name = 'Name is required';
      isValid = false;
    }

    if (!formData.pageType) {
      newErrors.pageType = 'Page type is required';
      isValid = false;
    }

    // Validate sections based on schema
    if (selectedPageType) {
      selectedPageType.sections.forEach(section => {
        section.fields.forEach(field => {
          if (field.required) {
            const sectionData = formData.sections[section.key];
            
            if (section.type === 'repeater') {
              // Validate repeater items
              const items = Array.isArray(sectionData) ? sectionData : [];
              items.forEach((item: any, index: number) => {
                if (!item[field.name]?.trim()) {
                  if (!newErrors[section.key]) newErrors[section.key] = {};
                  if (!newErrors[section.key][index]) newErrors[section.key][index] = {};
                  newErrors[section.key][index][field.name] = `${field.label} is required`;
                  isValid = false;
                }
              });
            } else {
              // Validate single section field
              if (!sectionData?.[field.name]?.trim()) {
                if (!newErrors[section.key]) newErrors[section.key] = {};
                newErrors[section.key][field.name] = `${field.label} is required`;
                isValid = false;
              }
            }
          }
        });
      });
    }

    setErrors(newErrors);
    return isValid;
  };

  // Submit form
  const handleSubmit = async (status?: 'draft' | 'published') => {
    if (!validateForm()) {
      toast.error('Please fill all required fields');
      setActiveStep(0); // Go back to first step to show errors
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        status: status || formData.status,
        // Ensure slug is generated if not provided
        slug: formData.slug || formData.name?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      };

      let response;
      if (isEdit && id) {
        response = await pageContentService.update(id, payload);
      } else {
        response = await pageContentService.create(payload);
      }

      if (response.success) {
        setSnackbar({
          open: true,
          message: isEdit ? 'Content updated successfully!' : 'Content created successfully!',
          severity: 'success',
        });
        
        if (!isEdit) {
          // Redirect to edit mode after creation
          setTimeout(() => {
            navigate(`/admin/page-content/edit/${response.data._id}`);
          }, 1500);
        }
      }
    } catch (error: any) {
      console.error('Save error:', error);
      setSnackbar({
        open: true,
        message: error?.message || 'Failed to save content',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  // Render section fields
  const renderSectionFields = (section: import('../../types/pageContent').SectionDefinition) => {
    const sectionData = formData.sections[section.key];
    const sectionErrors = errors[section.key];

    if (section.type === 'repeater') {
      // Render as repeater
      const items = Array.isArray(sectionData) ? sectionData : [];
      return (
        <RepeaterSection
          key={section.key}
          sectionKey={section.key}
          sectionLabel={section.label}
          fields={section.fields}
          items={items}
          onChange={(newItems) => handleRepeaterChange(section.key, newItems)}
          errors={sectionErrors}
          disabled={saving}
        />
      );
    }

    // Render as single section object
    return (
      <Paper 
        key={section.key}
        elevation={0} 
        sx={{ 
          border: '1px solid', 
          borderColor: 'divider', 
          borderRadius: 2, 
          p: 3, 
          mb: 3 
        }}
      >
        <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
          {section.label}
        </Typography>
        
        {section.fields.map((field) => (
          <DynamicField
            key={field.name}
            field={field}
            value={sectionData?.[field.name]}
            onChange={(fieldName, value) => handleSectionChange(section.key, fieldName, value)}
            errors={sectionErrors?.[field.name] ? { [field.name]: sectionErrors[field.name] } : {}}
            disabled={saving}
          />
        ))}
      </Paper>
    );
  };

  // Render preview (simplified - you can enhance this)
  const renderPreview = () => {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info" sx={{ mb: 3 }}>
          Preview shows a simplified representation. Actual rendering depends on your frontend templates.
        </Alert>
        
        <Paper elevation={2} sx={{ p: 3, minHeight: 400 }}>
          <Typography variant="h4" gutterBottom>
            {formData.title || formData.name || 'Page Title'}
          </Typography>
          
          {formData.subTitle && (
            <Typography variant="subtitle1" color="textSecondary" sx={{ mb: 3 }}>
              {formData.subTitle}
            </Typography>
          )}
          
          {/* Render sections preview */}
          {selectedPageType?.sections.map(section => {
            const data = formData.sections[section.key];
            return (
              <Box key={section.key} sx={{ mb: 4, pb: 3, borderBottom: '1px dashed', borderColor: 'divider' }}>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  {section.label}
                </Typography>
                
                {section.type === 'repeater' && Array.isArray(data) ? (
                  data.map((item: any, idx: number) => (
                    <Box key={idx} sx={{ mb: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                      {item.Heading && <Typography variant="subtitle1" fontWeight={500}>{item.Heading}</Typography>}
                      {item.description && <Typography variant="body2">{item.description}</Typography>}
                    </Box>
                  ))
                ) : (
                  <Typography variant="body2">
                    {data?.description || data?.text || 'Content goes here...'}
                  </Typography>
                )}
              </Box>
            );
          })}
        </Paper>
      </Box>
    );
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const steps = ['Basic Info', 'Page Content', 'SEO & Settings', 'Preview'];

  return (
    <Box sx={{ maxWidth: '1400px', mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Box>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/admin/page-content')}
            sx={{ mb: 1 }}
          >
            Back to List
          </Button>
          <Typography variant="h4" fontWeight={600}>
            {isEdit ? 'Edit Page Content' : 'Create Page Content'}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {isEdit ? `Editing: ${formData.name}` : 'Fill in the details to create new page content'}
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<PreviewIcon />}
            onClick={() => setShowPreview(!showPreview)}
          >
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
            onClick={() => handleSubmit('draft')}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button
            variant="contained"
            color="success"
            onClick={() => handleSubmit('published')}
            disabled={saving}
          >
            Publish
          </Button>
        </Box>
      </Box>

      {/* Main Content */}
      <Box sx={{ display: 'flex', gap: 3 }}>
        {/* Editor */}
        <Box sx={{ flex: showPreview ? 2 : 1 }}>
          <Paper elevation={0} sx={{ borderRadius: 2, overflow: 'hidden' }}>
            {/* Stepper */}
            <Box sx={{ px: 3, pt: 3, pb: 2 }}>
              <Stepper activeStep={activeStep} alternativeLabel>
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            </Box>

            <Divider />

            {/* Tab Content */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
              <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)}>
                <Tab label="Content" icon={<SettingsIcon />} iconPosition="start" />
                <Tab label="SEO" icon={<SeoIcon />} iconPosition="start" />
              </Tabs>
            </Box>

            <TabPanel value={activeTab} index={0}>
              {/* Step 1: Basic Info */}
              {activeStep === 0 && (
                <Box sx={{ maxWidth: 600 }}>
                  <Typography variant="h6" sx={{ mb: 3 }}>Basic Information</Typography>
                  
                  <TextField
                    fullWidth
                    label="Page Name *"
                    value={formData.name}
                    onChange={(e) => handleMetaChange('name', e.target.value)}
                    error={!!errors.name}
                    helperText={errors.name || 'Unique identifier for this page content'}
                    disabled={isEdit || saving}
                    sx={{ mb: 2 }}
                  />

                  <TextField
                    fullWidth
                    label="Slug"
                    value={formData.slug || ''}
                    onChange={(e) => handleMetaChange('slug', e.target.value)}
                    helperText="URL-friendly version of name (auto-generated if empty)"
                    disabled={saving}
                    sx={{ mb: 2 }}
                  />

                  <FormControl fullWidth sx={{ mb: 2 }} error={!!errors.pageType}>
                    <InputLabel>Page Type *</InputLabel>
                    <Select
                      value={formData.pageType}
                      onChange={(e) => handlePageTypeChange(e.target.value)}
                      label="Page Type *"
                      disabled={isEdit || saving}
                    >
                      {schema?.pageTypes.map((pt) => (
                        <MenuItem key={pt.type} value={pt.type}>
                          {pt.label}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.pageType && <Typography color="error" variant="caption">{errors.pageType}</Typography>}
                  </FormControl>

                  <TextField
                    fullWidth
                    label="Page Title (SEO)"
                    value={formData.title || ''}
                    onChange={(e) => handleMetaChange('title', e.target.value)}
                    helperText="Appears in browser tab and search results"
                    disabled={saving}
                    sx={{ mb: 2 }}
                  />

                  <TextField
                    fullWidth
                    label="Subtitle"
                    value={formData.subTitle || ''}
                    onChange={(e) => handleMetaChange('subTitle', e.target.value)}
                    multiline
                    rows={2}
                    disabled={saving}
                    sx={{ mb: 2 }}
                  />

                  <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={formData.isNavbar || false}
                          onChange={(e) => handleMetaChange('isNavbar', e.target.checked)}
                          disabled={saving}
                        />
                      }
                      label="Show in Navbar"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={formData.isFooter || false}
                          onChange={(e) => handleMetaChange('isFooter', e.target.checked)}
                          disabled={saving}
                        />
                      }
                      label="Show in Footer"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={formData.isFeatured || false}
                          onChange={(e) => handleMetaChange('isFeatured', e.target.checked)}
                          disabled={saving}
                        />
                      }
                      label="Featured"
                    />
                  </Box>

                  {formData.isNavbar && (
                    <TextField
                      fullWidth
                      label="Navbar Display Title"
                      value={formData.navbarTitle || ''}
                      onChange={(e) => handleMetaChange('navbarTitle', e.target.value)}
                      helperText="Text to show in navigation (defaults to name)"
                      disabled={saving}
                      sx={{ mb: 2 }}
                    />
                  )}
                </Box>
              )}

              {/* Step 2: Page Content Sections */}
              {activeStep === 1 && (
                <Box>
                  {!selectedPageType ? (
                    <Alert severity="warning">
                      Please select a Page Type in the Basic Info step to configure content sections.
                    </Alert>
                  ) : (
                    <>
                      <Typography variant="h6" sx={{ mb: 3 }}>
                        Content Sections for {selectedPageType.label}
                      </Typography>
                      
                      {selectedPageType.sections.map((section) => 
                        renderSectionFields(section)
                      )}
                    </>
                  )}
                </Box>
              )}

              {/* Navigation */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                <Button
                  disabled={activeStep === 0}
                  onClick={() => setActiveStep(prev => prev - 1)}
                >
                  Back
                </Button>
                <Button
                  variant="contained"
                  onClick={() => setActiveStep(prev => Math.min(prev + 1, steps.length - 1))}
                  disabled={!selectedPageType && activeStep === 1}
                >
                  {activeStep === steps.length - 1 ? 'Finish' : 'Next'}
                </Button>
              </Box>
            </TabPanel>

            <TabPanel value={activeTab} index={1}>
              {/* SEO Settings */}
              <Box sx={{ maxWidth: 600 }}>
                <Typography variant="h6" sx={{ mb: 3 }}>SEO Settings</Typography>
                
                <TextField
                  fullWidth
                  label="Meta Title"
                  value={formData.seo?.metaTitle || ''}
                  onChange={(e) => handleSeoChange('metaTitle', e.target.value)}
                  helperText="Recommended: 50-60 characters"
                  disabled={saving}
                  sx={{ mb: 2 }}
                />

                <TextField
                  fullWidth
                  label="Meta Description"
                  value={formData.seo?.metaDescription || ''}
                  onChange={(e) => handleSeoChange('metaDescription', e.target.value)}
                  helperText="Recommended: 150-160 characters"
                  multiline
                  rows={3}
                  disabled={saving}
                  sx={{ mb: 2 }}
                />

                <TextField
                  fullWidth
                  label="Keywords (comma-separated)"
                  value={formData.seo?.keywords?.join(', ') || ''}
                  onChange={(e) => handleSeoChange('keywords', e.target.value.split(',').map(k => k.trim()).filter(Boolean))}
                  helperText="Enter keywords separated by commas"
                  disabled={saving}
                  sx={{ mb: 2 }}
                />

                <DynamicField
                  field={{
                    name: 'ogImage',
                    type: 'image',
                    label: 'Open Graph Image',
                    helperText: 'Image for social media sharing (1200x630px recommended)',
                  }}
                  value={formData.seo?.ogImage}
                  onChange={(fieldName, value) => handleSeoChange('ogImage', value)}
                  disabled={saving}
                />
              </Box>
            </TabPanel>
          </Paper>
        </Box>

        {/* Preview Panel */}
        {showPreview && (
          <Box sx={{ width: 400, position: 'sticky', top: 24, height: 'fit-content' }}>
            <Paper elevation={2} sx={{ borderRadius: 2, overflow: 'hidden' }}>
              <Box sx={{ p: 2, bgcolor: 'primary.main', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle1" fontWeight={500}>Live Preview</Typography>
                <Chip label={formData.status} size="small" color={formData.status === 'published' ? 'success' : 'default'} />
              </Box>
              {renderPreview()}
            </Paper>
          </Box>
        )}
      </Box>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
// BlogCategoryEditor.tsx
import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Box,
    Typography,
    FormControl,
    FormControlLabel,
    Switch,
    InputAdornment,
    IconButton,
    Tooltip,
    CircularProgress,
    Alert,
    Divider,
    Grid,
} from '@mui/material';
import {
    Close as CloseIcon,
    Save as SaveIcon,
    Link as LinkIcon,
    Info as InfoIcon,
    Refresh as RefreshIcon,
    Category as CategoryIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../../axiosInstance';

interface BlogCategoryEditorProps {
    open: boolean;
    onClose: () => void;
    category: BlogCategory | null;
    onSave: () => void;
}

interface BlogCategory {
    _id: string;
    name: string;
    slug: string;
    excerpt?: string;
    isActive: boolean;
    blogCount?: number;
    createdAt?: string;
    updatedAt?: string;
}

const BlogCategoryEditor: React.FC<BlogCategoryEditorProps> = ({
    open,
    onClose,
    category,
    onSave,
}) => {
    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        excerpt: '',
        isActive: true,
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [autoGenerateSlug, setAutoGenerateSlug] = useState(true);

    useEffect(() => {
        if (category) {
            setFormData({
                name: category.name || '',
                slug: category.slug || '',
                excerpt: category.excerpt || '',
                isActive: category.isActive !== undefined ? category.isActive : true,
            });
        } else {
            setFormData({
                name: '',
                slug: '',
                excerpt: '',
                isActive: true,
            });
        }
        setErrors({});
    }, [category, open]);

    const generateSlug = (text: string) => {
        return text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    };

    const handleInputChange = (field: string, value: any) => {
        setFormData(prev => {
            const updated = { ...prev, [field]: value };
            
            // Auto-generate slug from name
            if (field === 'name' && autoGenerateSlug) {
                updated.slug = generateSlug(value);
            }
            
            return updated;
        });
        
        // Clear error for this field
        if (errors[field]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.name.trim()) {
            newErrors.name = 'Name is required';
        }

        if (!formData.slug.trim()) {
            newErrors.slug = 'Slug is required';
        } else if (!/^[a-z0-9-]+$/.test(formData.slug)) {
            newErrors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) {
            return;
        }

        setLoading(true);
        try {
            if (category) {
                await api.put(`/blog-categories/${category._id}`, formData);
                toast.success('Category updated successfully');
            } else {
                await api.post('/blog-categories', formData);
                toast.success('Category created successfully');
            }
            onSave();
            onClose();
        } catch (error: any) {
            const errorMessage = error.response?.data?.error || 'Failed to save category';
            toast.error(errorMessage);
            
            // Handle duplicate key errors
            if (errorMessage.includes('slug')) {
                setErrors(prev => ({ ...prev, slug: errorMessage }));
            } else if (errorMessage.includes('name')) {
                setErrors(prev => ({ ...prev, name: errorMessage }));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: '16px',
                },
            }}
        >
            <DialogTitle>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CategoryIcon sx={{ color: '#6366f1' }} />
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {category ? 'Edit Category' : 'Create New Category'}
                        </Typography>
                    </Box>
                    <IconButton onClick={onClose} size="small">
                        <CloseIcon />
                    </IconButton>
                </Box>
            </DialogTitle>

            <DialogContent dividers>
                <Box sx={{ mt: 2 }}>
                    <Grid container spacing={2}>
                        {/* Name */}
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Category Name"
                                value={formData.name}
                                onChange={(e) => handleInputChange('name', e.target.value)}
                                error={!!errors.name}
                                helperText={errors.name}
                                required
                                size="small"
                                placeholder="e.g., Technology"
                            />
                        </Grid>

                        {/* Slug */}
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Slug"
                                value={formData.slug}
                                onChange={(e) => {
                                    setAutoGenerateSlug(false);
                                    handleInputChange('slug', e.target.value);
                                }}
                                error={!!errors.slug}
                                helperText={errors.slug || 'URL-friendly identifier (auto-generated from name)'}
                                required
                                size="small"
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <LinkIcon sx={{ fontSize: 16, color: '#9ca3af' }} />
                                        </InputAdornment>
                                    ),
                                    endAdornment: (
                                        <Tooltip title="Regenerate from name">
                                            <IconButton
                                                size="small"
                                                onClick={() => {
                                                    setAutoGenerateSlug(true);
                                                    handleInputChange('slug', generateSlug(formData.name));
                                                }}
                                            >
                                                <RefreshIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    ),
                                }}
                                placeholder="technology"
                            />
                        </Grid>

                        {/* Excerpt */}
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Description"
                                value={formData.excerpt}
                                onChange={(e) => handleInputChange('excerpt', e.target.value)}
                                multiline
                                rows={3}
                                size="small"
                                placeholder="Brief description of this category (optional)"
                            />
                        </Grid>

                        {/* Active Status */}
                        <Grid item xs={12}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                        Active Status
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                        {formData.isActive
                                            ? 'Category will be visible on the website'
                                            : 'Category will be hidden from the website'}
                                    </Typography>
                                </Box>
                                <FormControlLabel
                                    control={
                                        <Switch
                                            checked={formData.isActive}
                                            onChange={(e) => handleInputChange('isActive', e.target.checked)}
                                            color="primary"
                                        />
                                    }
                                    label={formData.isActive ? 'Active' : 'Inactive'}
                                />
                            </Box>
                        </Grid>

                        {/* Preview */}
                        <Grid item xs={12}>
                            <Divider sx={{ my: 1 }} />
                            <Box sx={{ mt: 2, p: 2, bgcolor: '#f9fafb', borderRadius: '8px' }}>
                                <Typography variant="caption" sx={{ color: '#9ca3af', fontWeight: 600 }}>
                                    PREVIEW
                                </Typography>
                                <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Box
                                        sx={{
                                            width: 32,
                                            height: 32,
                                            borderRadius: '8px',
                                            bgcolor: '#6366f1',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <CategoryIcon sx={{ fontSize: 16, color: 'white' }} />
                                    </Box>
                                    <Box>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                            {formData.name || 'Category Name'}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#9ca3af', fontFamily: 'monospace' }}>
                                            /{formData.slug || 'category-slug'}
                                        </Typography>
                                    </Box>
                                </Box>
                                {formData.excerpt && (
                                    <Typography variant="caption" sx={{ color: '#6b7280', display: 'block', mt: 1 }}>
                                        {formData.excerpt}
                                    </Typography>
                                )}
                            </Box>
                        </Grid>
                    </Grid>
                </Box>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <Button
                    onClick={onClose}
                    sx={{ textTransform: 'none' }}
                >
                    Cancel
                </Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={16} /> : <SaveIcon />}
                    sx={{
                        backgroundColor: '#6366f1',
                        '&:hover': { backgroundColor: '#4f46e5' },
                        textTransform: 'none',
                        borderRadius: '8px',
                        px: 3,
                    }}
                >
                    {category ? 'Update Category' : 'Create Category'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default BlogCategoryEditor;
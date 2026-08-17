// CategoryEditor.tsx
import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Button,
    Grid,
    FormControlLabel,
    Switch,
    CircularProgress,
    IconButton,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';
import api from '../../axiosInstance';

export interface Category {
    _id?: string;
    name: string;
    hiName?: string;
    slug: string;
    hiSlug: string;
    description?: string;
    hiDescription?: string;
    icon?: string;
    color?: string;
    isNavbar: boolean;
    hasDropdown: boolean;
    isActive: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

interface CategoryEditorProps {
    open: boolean;
    onClose: () => void;
    category: Category | null;
    onSave: () => void;
}

const defaultCategory: Category = {
    name: '',
    hiName: '',
    slug: '',
    hiSlug: '',
    description: '',
    hiDescription: '',
    icon: '',
    color: '#6366f1',
    isNavbar: false,
    hasDropdown: false,
    isActive: true,
    order: 0,
};

const CategoryEditor: React.FC<CategoryEditorProps> = ({ open, onClose, category, onSave }) => {
    const [formData, setFormData] = useState<Category>(defaultCategory);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (category) {
            setFormData(category);
        } else {
            setFormData(defaultCategory);
        }
        setErrors({});
    }, [category, open]);

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.name.trim()) {
            newErrors.name = 'Name is required';
        }
        if (!formData.slug.trim()) {
            newErrors.slug = 'Slug is required';
        }
        if (!formData.hiSlug.trim()) {
            newErrors.hiSlug = 'Hindi slug is required';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (field: keyof Category, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        // Clear error when field is modified
        if (errors[field]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            if (formData._id) {
                await api.put(`/categories/${formData._id}`, formData);
                toast.success('Category updated successfully');
            } else {
                await api.post('/categories', formData);
                toast.success('Category created successfully');
            }
            onSave();
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save category');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {formData._id ? 'Edit Category' : 'Create Category'}
                <IconButton onClick={onClose} size="small">
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers>
                <Grid container spacing={3}>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Name *"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            error={!!errors.name}
                            helperText={errors.name}
                            required
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Hindi Name"
                            value={formData.hiName}
                            onChange={(e) => handleChange('hiName', e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Slug *"
                            value={formData.slug}
                            onChange={(e) => handleChange('slug', e.target.value)}
                            error={!!errors.slug}
                            helperText={errors.slug}
                            required
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Hindi Slug *"
                            value={formData.hiSlug}
                            onChange={(e) => handleChange('hiSlug', e.target.value)}
                            error={!!errors.hiSlug}
                            helperText={errors.hiSlug}
                            required
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 12 }}>
                        <TextField
                            fullWidth
                            label="Description"
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                            multiline
                            rows={2}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 12 }}>
                        <TextField
                            fullWidth
                            label="Hindi Description"
                            value={formData.hiDescription}
                            onChange={(e) => handleChange('hiDescription', e.target.value)}
                            multiline
                            rows={2}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Icon (emoji or icon name)"
                            value={formData.icon}
                            onChange={(e) => handleChange('icon', e.target.value)}
                            helperText="You can use emoji or icon class name"
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Color"
                            type="color"
                            value={formData.color}
                            onChange={(e) => handleChange('color', e.target.value)}
                            sx={{ '& input': { height: '40px' } }}
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <TextField
                            fullWidth
                            label="Order"
                            type="number"
                            value={formData.order}
                            onChange={(e) => handleChange('order', parseInt(e.target.value) || 0)}
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={formData.isActive}
                                    onChange={(e) => handleChange('isActive', e.target.checked)}
                                />
                            }
                            label="Active"
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={formData.isNavbar}
                                    onChange={(e) => handleChange('isNavbar', e.target.checked)}
                                />
                            }
                            label="Show in Navbar"
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={formData.hasDropdown}
                                    onChange={(e) => handleChange('hasDropdown', e.target.checked)}
                                />
                            }
                            label="Has Dropdown"
                        />
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose} disabled={loading}>
                    Cancel
                </Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    disabled={loading}
                    sx={{
                        backgroundColor: '#6366f1',
                        '&:hover': { backgroundColor: '#4f46e5' },
                        textTransform: 'none',
                    }}
                >
                    {loading ? <CircularProgress size={24} /> : formData._id ? 'Update' : 'Create'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default CategoryEditor;


import {
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Typography,
    Box,
} from '@mui/material';


export interface SubCategory {
    _id?: string;
    name: string;
    slug: string;
    description?: string;
    hiName: string;
    hiSlug: string;
    hiDscription?: string;
    category: string | { _id: string; name: string; hiName?: string; slug: string; color?: string };
    isActive: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

interface CategoryOption {
    _id: string;
    name: string;
    hiName?: string;
    slug: string;
    color?: string;
}

interface SubCategoryEditorProps {
    open: boolean;
    onClose: () => void;
    subCategory: SubCategory | null;
    onSave: () => void;
}

const defaultSubCategory: SubCategory = {
    name: '',
    slug: '',
    description: '',
    hiName: '',
    hiSlug: '',
    hiDscription: '',
    category: '',
    isActive: true,
    order: 0,
};

export const SubCategoryEditor: React.FC<SubCategoryEditorProps> = ({ open, onClose, subCategory, onSave }) => {
    const [formData, setFormData] = useState<SubCategory>(defaultSubCategory);
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<CategoryOption[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (open) {
            loadCategories();
            if (subCategory) {
                setFormData({
                    ...subCategory,
                    category: typeof subCategory.category === 'object' 
                        ? subCategory.category._id 
                        : subCategory.category,
                });
            } else {
                setFormData(defaultSubCategory);
            }
            setErrors({});
        }
    }, [subCategory, open]);

    const loadCategories = async () => {
        try {
            setLoadingCategories(true);
            const response = await api.get('/categories?isActive=true&limit=100');
            setCategories(response.data.data || []);
        } catch (error: any) {
            toast.error('Failed to load categories');
        } finally {
            setLoadingCategories(false);
        }
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.name.trim()) {
            newErrors.name = 'Name is required';
        }
        if (!formData.slug.trim()) {
            newErrors.slug = 'Slug is required';
        }
        if (!formData.hiName.trim()) {
            newErrors.hiName = 'Hindi name is required';
        }
        if (!formData.hiSlug.trim()) {
            newErrors.hiSlug = 'Hindi slug is required';
        }
        if (!formData.category) {
            newErrors.category = 'Category is required';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (field: keyof SubCategory, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            const payload = {
                ...formData,
                category: formData.category,
            };

            if (formData._id) {
                await api.put(`/categories/sub/${formData._id}`, payload);
                toast.success('SubCategory updated successfully');
            } else {
                await api.post('/categories/sub', payload);
                toast.success('SubCategory created successfully');
            }
            onSave();
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save subcategory');
        } finally {
            setLoading(false);
        }
    };

    const getSelectedCategoryName = () => {
        if (!formData.category) return '';
        const cat = categories.find(c => c._id === formData.category);
        return cat ? `${cat.name} ${cat.hiName ? `(${cat.hiName})` : ''}` : '';
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">
                    {formData._id ? 'Edit SubCategory' : 'Create SubCategory'}
                </Typography>
                <IconButton onClick={onClose} size="small">
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers>
                <Grid container spacing={3}>
                    {/* Category Selection */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <FormControl fullWidth error={!!errors.category} required>
                            <InputLabel>Parent Category</InputLabel>
                            <Select
                                value={formData.category}
                                onChange={(e) => handleChange('category', e.target.value)}
                                label="Parent Category"
                                disabled={loadingCategories}
                            >
                                <MenuItem value="">
                                    <em>Select a category</em>
                                </MenuItem>
                                {categories.map((cat) => (
                                    <MenuItem key={cat._id} value={cat._id}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            {cat.color && (
                                                <Box
                                                    sx={{
                                                        width: 12,
                                                        height: 12,
                                                        borderRadius: '50%',
                                                        backgroundColor: cat.color,
                                                        display: 'inline-block',
                                                    }}
                                                />
                                            )}
                                            <span>{cat.name}</span>
                                            {cat.hiName && (
                                                <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                                    ({cat.hiName})
                                                </Typography>
                                            )}
                                        </Box>
                                    </MenuItem>
                                ))}
                            </Select>
                            {errors.category && (
                                <Typography variant="caption" color="error">
                                    {errors.category}
                                </Typography>
                            )}
                        </FormControl>
                    </Grid>

                    {/* Name Fields */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Name *"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            error={!!errors.name}
                            helperText={errors.name}
                            required
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Hindi Name *"
                            value={formData.hiName}
                            onChange={(e) => handleChange('hiName', e.target.value)}
                            error={!!errors.hiName}
                            helperText={errors.hiName}
                            required
                        />
                    </Grid>

                    {/* Slug Fields */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Slug *"
                            value={formData.slug}
                            onChange={(e) => handleChange('slug', e.target.value)}
                            error={!!errors.slug}
                            helperText={errors.slug}
                            required
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Hindi Slug *"
                            value={formData.hiSlug}
                            onChange={(e) => handleChange('hiSlug', e.target.value)}
                            error={!!errors.hiSlug}
                            helperText={errors.hiSlug}
                            required
                        />
                    </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Order"
                            type="number"
                            value={formData.order}
                            onChange={(e) => handleChange('order', parseInt(e.target.value) || 0)}
                            helperText="Lower numbers appear first"
                        />
                    </Grid>

                    {/* Description Fields */}
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Description"
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                            multiline
                            rows={3}
                        />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Hindi Description"
                            value={formData.hiDscription}
                            onChange={(e) => handleChange('hiDscription', e.target.value)}
                            multiline
                            rows={3}
                        />
                    </Grid>

                    {/* Order */}
                  

                    {/* Active Toggle */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={formData.isActive}
                                    onChange={(e) => handleChange('isActive', e.target.checked)}
                                    color="success"
                                />
                            }
                            label={
                                <Typography>
                                    {formData.isActive ? 'Active' : 'Inactive'}
                                </Typography>
                            }
                        />
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions sx={{ p: 2, gap: 1 }}>
                <Button onClick={onClose} disabled={loading} variant="outlined">
                    Cancel
                </Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    disabled={loading}
                    sx={{
                        backgroundColor: '#6366f1',
                        '&:hover': { backgroundColor: '#4f46e5' },
                        textTransform: 'none',
                        minWidth: 120,
                    }}
                >
                    {loading ? (
                        <CircularProgress size={24} sx={{ color: 'white' }} />
                    ) : formData._id ? (
                        'Update'
                    ) : (
                        'Create'
                    )}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

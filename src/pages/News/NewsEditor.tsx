// NewsEditor.tsx
import React, { useState, useEffect, useCallback } from 'react';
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
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Typography,
    Box,
    Chip,
    AppBar,
    Toolbar,
    Tabs,
    Tab,
    Autocomplete,
    InputAdornment,
    Paper,
} from '@mui/material';
import {
    Close as CloseIcon,
    Save as SaveIcon,
    Preview as PreviewIcon,
    Schedule as ScheduleIcon,
    Publish as PublishIcon,
    Image as ImageIcon,
    Videocam as VideoIcon,
    Article as ArticleIcon,
    Settings as SettingsIcon,
    Tag as TagIcon,
    Language as LanguageIcon,
    ArrowBack as ArrowBackIcon,
    ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import api from '../../axiosInstance';

export interface NewsArticle {
    _id?: string;
    title: string;
    hiTitle: string;
    slug: string;
    hiSlug?: string;
    summary?: string;
    hiSummary?: string;
    content: string;
    hiContent: string;
    category: string | { _id: string; name: string; hiName?: string; slug: string; color?: string };
    subCategory?: string | { _id: string; name: string; hiName?: string; slug: string };
    tags?: string[] | { _id: string; name: string; hiName?: string }[];
    type?: 'news' | 'article' | 'blog' | 'press-release';
    status?: 'draft' | 'published' | 'archived' | 'pending';
    author?: string;
    featuredImage?: string;
    featuredImageCaption?: string;
    videos?: Array<{ url: string; title?: string; thumbnail?: string }>;
    source?: { name: string; url?: string };
    isBreaking: boolean;
    isFeatured: boolean;
    isTrending: boolean;
    scheduledAt?: string;
    publishedAt?: string;
    views?: number;
    likes?: number;
    readTime?: number;
    metaTitle?: string;
    hiMetaTitle?: string;
    metaDescription?: string;
    hiMetaDescription?: string;
    metaKeywords?: string;
    hiMetaKeywords?: string;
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

interface SubCategoryOption {
    _id: string;
    name: string;
    hiName?: string;
    slug: string;
    category: string;
}

interface TagOption {
    _id: string;
    name: string;
    hiName?: string;
    slug: string;
}

interface NewsEditorProps {
    open: boolean;
    onClose: () => void;
    news: NewsArticle | null;
    onSave: () => void;
}

const defaultNews: NewsArticle = {
    title: '',
    hiTitle: '',
    slug: '',
    hiSlug: '',
    summary: '',
    hiSummary: '',
    content: '',
    hiContent: '',
    category: '',
    subCategory: '',
    tags: [],
    type: 'news',
    status: 'draft',
    author: '',
    featuredImage: '',
    featuredImageCaption: '',
    videos: [],
    source: { name: '', url: '' },
    isBreaking: false,
    isFeatured: false,
    isTrending: false,
    metaTitle: '',
    hiMetaTitle: '',
    metaDescription: '',
    hiMetaDescription: '',
    metaKeywords: '',
    hiMetaKeywords: '',
    readTime: 0,
};

const TabPanel = ({ children, value, index }: { children: React.ReactNode; value: number; index: number }) => (
    <div role="tabpanel" hidden={value !== index}>
        {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
);

const NewsEditor: React.FC<NewsEditorProps> = ({ open, onClose, news, onSave }) => {
    const [formData, setFormData] = useState<NewsArticle>(defaultNews);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [activeTab, setActiveTab] = useState(0);
    const [activeLang, setActiveLang] = useState<'en' | 'hi'>('en');

    // Dropdown options
    const [categories, setCategories] = useState<CategoryOption[]>([]);
    const [subCategories, setSubCategories] = useState<SubCategoryOption[]>([]);
    const [tags, setTags] = useState<TagOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(false);

    useEffect(() => {
        if (open) {
            loadOptions();
            if (news) {
                const categoryId = typeof news.category === 'object' ? news.category._id : news.category;
                const subCategoryId = typeof news.subCategory === 'object' ? news.subCategory?._id : news.subCategory;
                const tagIds = news.tags?.map(t => typeof t === 'object' ? t._id : t) || [];

                setFormData({
                    ...news,
                    category: categoryId,
                    subCategory: subCategoryId || '',
                    tags: tagIds,
                });
            } else {
                setFormData(defaultNews);
            }
            setErrors({});
            setActiveTab(0);
        }
    }, [news, open]);

    const loadOptions = async () => {
        try {
            setLoadingOptions(true);
            const [catRes] = await Promise.all([
                api.get('/categories?isActive=true&limit=100')
            ]);
            setCategories(catRes.data.data || []);
            // setTags(tagRes.data.data || []);
        } catch (error) {
            console.error('Failed to load options', error);
        } finally {
            setLoadingOptions(false);
        }
    };

    const loadSubCategories = useCallback(async (categoryId: string) => {
        if (!categoryId) {
            setSubCategories([]);
            return;
        }
        try {
            const response = await api.get(`/categories/sub?category=${categoryId}&limit=100`);
            setSubCategories(response.data.data || []);
        } catch (error) {
            console.error('Failed to load subcategories', error);
        }
    }, []);

    useEffect(() => {
        if (formData.category) {
            loadSubCategories(formData.category as string);
        }
    }, [formData.category, loadSubCategories]);

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.title.trim()) newErrors.title = 'Title is required';
        if (!formData.hiTitle.trim()) newErrors.hiTitle = 'Hindi title is required';
        if (!formData.slug.trim()) newErrors.slug = 'Slug is required';
        if (!formData.content.trim()) newErrors.content = 'Content is required';
        if (!formData.hiContent.trim()) newErrors.hiContent = 'Hindi content is required';
        if (!formData.category) newErrors.category = 'Category is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (field: keyof NewsArticle, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleSubmit = async (status?: string) => {
        const finalData = { ...formData };
        if (status) finalData.status = status;
        
        if (!validateForm()) {
            toast.error('Please fill all required fields');
            return;
        }

        setLoading(true);
        try {
            if (finalData._id) {
                await api.put(`/news/${finalData._id}`, finalData);
                toast.success('News updated successfully');
            } else {
                await api.post('/news', finalData);
                toast.success('News created successfully');
            }
            onSave();
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to save news');
        } finally {
            setLoading(false);
        }
    };

    const handleQuickAction = async (action: string) => {
        if (!formData._id) {
            toast.error('Save the news first');
            return;
        }

        try {
            switch (action) {
                case 'breaking':
                    await api.patch(`/news/${formData._id}/breaking`);
                    handleChange('isBreaking', !formData.isBreaking);
                    toast.success(`Breaking ${!formData.isBreaking ? 'enabled' : 'disabled'}`);
                    break;
                case 'featured':
                    await api.patch(`/news/${formData._id}/featured`);
                    handleChange('isFeatured', !formData.isFeatured);
                    toast.success(`Featured ${!formData.isFeatured ? 'enabled' : 'disabled'}`);
                    break;
                case 'trending':
                    await api.patch(`/news/${formData._id}/trending`);
                    handleChange('isTrending', !formData.isTrending);
                    toast.success(`Trending ${!formData.isTrending ? 'enabled' : 'disabled'}`);
                    break;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Action failed');
        }
    };

    const renderContentFields = () => (
        <Grid container spacing={3}>
            <Grid size={{ xs: 12 }}>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                    <Button
                        variant={activeLang === 'en' ? 'contained' : 'outlined'}
                        size="small"
                        onClick={() => setActiveLang('en')}
                        startIcon={<LanguageIcon />}
                    >
                        English
                    </Button>
                    <Button
                        variant={activeLang === 'hi' ? 'contained' : 'outlined'}
                        size="small"
                        onClick={() => setActiveLang('hi')}
                        startIcon={<LanguageIcon />}
                    >
                        हिंदी
                    </Button>
                </Box>
            </Grid>

            {activeLang === 'en' ? (
                <>
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Title *"
                            value={formData.title}
                            onChange={(e) => handleChange('title', e.target.value)}
                            error={!!errors.title}
                            helperText={errors.title}
                            required
                        />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Summary"
                            value={formData.summary}
                            onChange={(e) => handleChange('summary', e.target.value)}
                            multiline
                            rows={3}
                        />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Content *"
                            value={formData.content}
                            onChange={(e) => handleChange('content', e.target.value)}
                            error={!!errors.content}
                            helperText={errors.content}
                            required
                            multiline
                            rows={15}
                            sx={{ '& textarea': { fontFamily: 'monospace' } }}
                        />
                    </Grid>
                </>
            ) : (
                <>
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Hindi Title *"
                            value={formData.hiTitle}
                            onChange={(e) => handleChange('hiTitle', e.target.value)}
                            error={!!errors.hiTitle}
                            helperText={errors.hiTitle}
                            required
                        />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Hindi Summary"
                            value={formData.hiSummary}
                            onChange={(e) => handleChange('hiSummary', e.target.value)}
                            multiline
                            rows={3}
                        />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <TextField
                            fullWidth
                            label="Hindi Content *"
                            value={formData.hiContent}
                            onChange={(e) => handleChange('hiContent', e.target.value)}
                            error={!!errors.hiContent}
                            helperText={errors.hiContent}
                            required
                            multiline
                            rows={15}
                            sx={{ '& textarea': { fontFamily: 'monospace' } }}
                        />
                    </Grid>
                </>
            )}
        </Grid>
    );

    const renderMetaFields = () => (
        <Grid container spacing={3}>
            <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                    English Meta
                </Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                    fullWidth
                    label="Meta Title"
                    value={formData.metaTitle}
                    onChange={(e) => handleChange('metaTitle', e.target.value)}
                />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                    fullWidth
                    label="Meta Keywords"
                    value={formData.metaKeywords}
                    onChange={(e) => handleChange('metaKeywords', e.target.value)}
                    helperText="Comma separated"
                />
            </Grid>
            <Grid size={{ xs: 12 }}>
                <TextField
                    fullWidth
                    label="Meta Description"
                    value={formData.metaDescription}
                    onChange={(e) => handleChange('metaDescription', e.target.value)}
                    multiline
                    rows={2}
                />
            </Grid>

            <Grid size={{ xs: 12 }} sx={{ mt: 2 }}>
                <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                    Hindi Meta
                </Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                    fullWidth
                    label="Hindi Meta Title"
                    value={formData.hiMetaTitle}
                    onChange={(e) => handleChange('hiMetaTitle', e.target.value)}
                />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                    fullWidth
                    label="Hindi Meta Keywords"
                    value={formData.hiMetaKeywords}
                    onChange={(e) => handleChange('hiMetaKeywords', e.target.value)}
                    helperText="Comma separated"
                />
            </Grid>
            <Grid size={{ xs: 12 }}>
                <TextField
                    fullWidth
                    label="Hindi Meta Description"
                    value={formData.hiMetaDescription}
                    onChange={(e) => handleChange('hiMetaDescription', e.target.value)}
                    multiline
                    rows={2}
                />
            </Grid>
        </Grid>
    );

    const renderMediaFields = () => (
        <Grid container spacing={3}>
            <Grid size={{ xs: 12 }}>
                <TextField
                    fullWidth
                    label="Featured Image URL"
                    value={formData.featuredImage}
                    onChange={(e) => handleChange('featuredImage', e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <ImageIcon />
                            </InputAdornment>
                        ),
                    }}
                />
                {formData.featuredImage && (
                    <Box sx={{ mt: 1, p: 1, border: '1px solid #e5e7eb', borderRadius: 1 }}>
                        <img
                            src={formData.featuredImage}
                            alt="Preview"
                            style={{ maxWidth: '100%', maxHeight: 200, objectFit: 'contain' }}
                        />
                    </Box>
                )}
            </Grid>
            <Grid size={{ xs: 12 }}>
                <TextField
                    fullWidth
                    label="Image Caption"
                    value={formData.featuredImageCaption}
                    onChange={(e) => handleChange('featuredImageCaption', e.target.value)}
                />
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle2" gutterBottom>Videos</Typography>
                {(formData.videos || []).map((video, index) => (
                    <Box key={index} sx={{ display: 'flex', gap: 1, mb: 1 }}>
                        <TextField
                            size="small"
                            label="Video URL"
                            value={video.url}
                            onChange={(e) => {
                                const updatedVideos = [...(formData.videos || [])];
                                updatedVideos[index] = { ...updatedVideos[index], url: e.target.value };
                                handleChange('videos', updatedVideos);
                            }}
                            fullWidth
                        />
                        <TextField
                            size="small"
                            label="Title"
                            value={video.title || ''}
                            onChange={(e) => {
                                const updatedVideos = [...(formData.videos || [])];
                                updatedVideos[index] = { ...updatedVideos[index], title: e.target.value };
                                handleChange('videos', updatedVideos);
                            }}
                        />
                        <IconButton
                            size="small"
                            color="error"
                            onClick={() => {
                                const updatedVideos = (formData.videos || []).filter((_, i) => i !== index);
                                handleChange('videos', updatedVideos);
                            }}
                        >
                            <CloseIcon />
                        </IconButton>
                    </Box>
                ))}
                <Button
                    size="small"
                    startIcon={<VideoIcon />}
                    onClick={() => {
                        const updatedVideos = [...(formData.videos || []), { url: '', title: '' }];
                        handleChange('videos', updatedVideos);
                    }}
                >
                    Add Video
                </Button>
            </Grid>
        </Grid>
    );

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullScreen
            PaperProps={{
                sx: {
                    backgroundColor: '#f9fafb',
                },
            }}
        >
            {/* App Bar */}
            <AppBar
                position="sticky"
                sx={{
                    backgroundColor: 'white',
                    color: 'text.primary',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                }}
            >
                <Toolbar>
                    <IconButton edge="start" onClick={onClose}>
                        <CloseIcon />
                    </IconButton>
                    <Typography variant="h6" sx={{ flex: 1, ml: 2, fontWeight: 600 }}>
                        {formData._id ? 'Edit News Article' : 'Create News Article'}
                    </Typography>

                    {/* Quick Actions for existing articles */}
                    {formData._id && (
                        <Box sx={{ display: 'flex', gap: 1, mr: 2 }}>
                            <Chip
                                label="Breaking"
                                color={formData.isBreaking ? 'error' : 'default'}
                                size="small"
                                onClick={() => handleQuickAction('breaking')}
                                sx={{ cursor: 'pointer' }}
                            />
                            <Chip
                                label="Featured"
                                color={formData.isFeatured ? 'warning' : 'default'}
                                size="small"
                                onClick={() => handleQuickAction('featured')}
                                sx={{ cursor: 'pointer' }}
                            />
                            <Chip
                                label="Trending"
                                color={formData.isTrending ? 'info' : 'default'}
                                size="small"
                                onClick={() => handleQuickAction('trending')}
                                sx={{ cursor: 'pointer' }}
                            />
                        </Box>
                    )}

                    <Button
                        variant="outlined"
                        onClick={() => handleSubmit('draft')}
                        disabled={loading}
                        sx={{ mr: 1, textTransform: 'none' }}
                    >
                        Save Draft
                    </Button>
                    <Button
                        variant="contained"
                        onClick={() => handleSubmit('published')}
                        disabled={loading}
                        startIcon={loading ? <CircularProgress size={20} /> : <PublishIcon />}
                        sx={{
                            backgroundColor: '#6366f1',
                            '&:hover': { backgroundColor: '#4f46e5' },
                            textTransform: 'none',
                        }}
                    >
                        Publish
                    </Button>
                </Toolbar>
            </AppBar>

            {/* Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', backgroundColor: 'white' }}>
                <Tabs
                    value={activeTab}
                    onChange={(_, newValue) => setActiveTab(newValue)}
                    variant="scrollable"
                    scrollButtons="auto"
                >
                    <Tab icon={<ArticleIcon />} label="Content" />
                    <Tab icon={<SettingsIcon />} label="Details" />
                    <Tab icon={<ImageIcon />} label="Media" />
                    <Tab icon={<TagIcon />} label="Meta" />
                </Tabs>
            </Box>

            {/* Content Area */}
            <DialogContent sx={{ p: 0, backgroundColor: '#f9fafb' }}>
                <TabPanel value={activeTab} index={0}>
                    {renderContentFields()}
                </TabPanel>

                <TabPanel value={activeTab} index={1}>
                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12, md: 6 }}>
                            <FormControl fullWidth error={!!errors.category} required>
                                <InputLabel>Category</InputLabel>
                                <Select
                                    value={formData.category}
                                    onChange={(e) => {
                                        handleChange('category', e.target.value);
                                        handleChange('subCategory', '');
                                    }}
                                    label="Category"
                                >
                                    <MenuItem value="">
                                        <em>Select category</em>
                                    </MenuItem>
                                    {categories.map((cat) => (
                                        <MenuItem key={cat._id} value={cat._id}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                {cat.color && (
                                                    <Box sx={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: cat.color }} />
                                                )}
                                                {cat.name} {cat.hiName && `(${cat.hiName})`}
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

                        <Grid size={{ xs: 12, md: 6 }}>
                            <FormControl fullWidth>
                                <InputLabel>Sub Category</InputLabel>
                                <Select
                                    value={formData.subCategory}
                                    onChange={(e) => handleChange('subCategory', e.target.value)}
                                    label="Sub Category"
                                    disabled={!formData.category}
                                >
                                    <MenuItem value="">
                                        <em>Select sub category</em>
                                    </MenuItem>
                                    {subCategories.map((sub) => (
                                        <MenuItem key={sub._id} value={sub._id}>
                                            {sub.name} {sub.hiName && `(${sub.hiName})`}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Autocomplete
                                multiple
                                options={tags}
                                getOptionLabel={(option) => `${option.name} ${option.hiName ? `(${option.hiName})` : ''}`}
                                value={tags.filter(t => (formData.tags as string[])?.includes(t._id))}
                                onChange={(_, newValue) => {
                                    handleChange('tags', newValue.map(t => t._id));
                                }}
                                renderInput={(params) => (
                                    <TextField {...params} label="Tags" placeholder="Select tags" />
                                )}
                                renderTags={(value, getTagProps) =>
                                    value.map((option, index) => (
                                        <Chip
                                            label={option.name}
                                            size="small"
                                            {...getTagProps({ index })}
                                            key={option._id}
                                        />
                                    ))
                                }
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
                                label="Hindi Slug"
                                value={formData.hiSlug}
                                onChange={(e) => handleChange('hiSlug', e.target.value)}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 4 }}>
                            <FormControl fullWidth>
                                <InputLabel>Type</InputLabel>
                                <Select
                                    value={formData.type}
                                    onChange={(e) => handleChange('type', e.target.value)}
                                    label="Type"
                                >
                                    <MenuItem value="news">News</MenuItem>
                                    <MenuItem value="article">Article</MenuItem>
                                    <MenuItem value="blog">Blog</MenuItem>
                                    <MenuItem value="press-release">Press Release</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid size={{ xs: 12, md: 4 }}>
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={formData.status}
                                    onChange={(e) => handleChange('status', e.target.value)}
                                    label="Status"
                                >
                                    <MenuItem value="draft">Draft</MenuItem>
                                    <MenuItem value="published">Published</MenuItem>
                                    <MenuItem value="archived">Archived</MenuItem>
                                    <MenuItem value="pending">Pending</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid size={{ xs: 12, md: 4 }}>
                            <TextField
                                fullWidth
                                label="Author"
                                value={formData.author}
                                onChange={(e) => handleChange('author', e.target.value)}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                label="Read Time (minutes)"
                                type="number"
                                value={formData.readTime}
                                onChange={(e) => handleChange('readTime', parseInt(e.target.value) || 0)}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                label="Scheduled At"
                                type="datetime-local"
                                value={formData.scheduledAt ? new Date(formData.scheduledAt).toISOString().slice(0, 16) : ''}
                                onChange={(e) => handleChange('scheduledAt', e.target.value ? new Date(e.target.value).toISOString() : null)}
                                InputLabelProps={{ shrink: true }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                label="Source Name"
                                value={formData.source?.name || ''}
                                onChange={(e) => handleChange('source', { ...formData.source, name: e.target.value })}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                label="Source URL"
                                value={formData.source?.url || ''}
                                onChange={(e) => handleChange('source', { ...formData.source, url: e.target.value })}
                            />
                        </Grid>

                        {formData._id && (
                            <>
                                <Grid size={{ xs: 12, md: 4 }}>
                                    <TextField
                                        fullWidth
                                        label="Views"
                                        type="number"
                                        value={formData.views || 0}
                                        disabled
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, md: 4 }}>
                                    <TextField
                                        fullWidth
                                        label="Likes"
                                        type="number"
                                        value={formData.likes || 0}
                                        disabled
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, md: 4 }}>
                                    <TextField
                                        fullWidth
                                        label="Published At"
                                        value={formData.publishedAt ? new Date(formData.publishedAt).toLocaleString() : 'Not published'}
                                        disabled
                                    />
                                </Grid>
                            </>
                        )}
                    </Grid>
                </TabPanel>

                <TabPanel value={activeTab} index={2}>
                    {renderMediaFields()}
                </TabPanel>

                <TabPanel value={activeTab} index={3}>
                    {renderMetaFields()}
                </TabPanel>
            </DialogContent>
        </Dialog>
    );
};

export default NewsEditor;
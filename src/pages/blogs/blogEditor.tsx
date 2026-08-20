// BlogEditor.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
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
    Chip,
    Autocomplete,
    Paper,
    Tabs,
    Tab,
    Select,
    MenuItem,
    InputLabel,
    OutlinedInput,
    FormHelperText,
    Card,
    CardMedia,
    LinearProgress,
    Avatar,
} from '@mui/material';
import {
    Close as CloseIcon,
    Save as SaveIcon,
    Link as LinkIcon,
    Info as InfoIcon,
    Refresh as RefreshIcon,
    Article as ArticleIcon,
    Image as ImageIcon,
    Title as TitleIcon,
    Description as DescriptionIcon,
    Category as CategoryIcon,
    LocalOffer as LocalOfferIcon,
    Search as SearchIcon,
    Settings as SettingsIcon,
    Visibility as VisibilityIcon,
    CloudUpload as CloudUploadIcon,
    Delete as DeleteIcon,
    Add as AddIcon,
    DragIndicator as DragIndicatorIcon,
    FormatBold as FormatBoldIcon,
    FormatItalic as FormatItalicIcon,
    FormatUnderlined as FormatUnderlinedIcon,
    FormatListBulleted as FormatListBulletedIcon,
    FormatListNumbered as FormatListNumberedIcon,
    FormatQuote as FormatQuoteIcon,
    Code as CodeIcon,
    Link as InsertLinkIcon,
    Image as InsertImageIcon,
    Undo as UndoIcon,
    Redo as RedoIcon,
    Preview as PreviewIcon,
    Edit as EditIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../../axiosInstance';
import RichTextEditor from '../../components/TextEditor';

interface BlogEditorProps {
    open: boolean;
    onClose: () => void;
    blog: Blog | null;
    categories: Category[];
    onSave: () => void;
}

interface Blog {
    _id: string;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    featuredImage?: string;
    image?: Array<{ url: string; caption?: string; alt?: string }>;
    author?: string;
    category: string;
    categoryName?: string;
    tags?: string[];
    status: 'draft' | 'published' | 'archived' | 'pending';
    featured: boolean;
    views: number;
    likes: number;
    readTime: number;
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string[];
    createdAt?: string;
    updatedAt?: string;
}

interface Category {
    _id: string;
    name: string;
    slug: string;
    isActive: boolean;
}

interface TabPanelProps {
    children?: React.ReactNode;
    index: number;
    value: number;
}

function TabPanel(props: TabPanelProps) {
    const { children, value, index, ...other } = props;

    return (
        <div
            role="tabpanel"
            hidden={value !== index}
            id={`blog-editor-tabpanel-${index}`}
            aria-labelledby={`blog-editor-tab-${index}`}
            {...other}
        >
            {value === index && (
                <Box sx={{ p: 3 }}>
                    {children}
                </Box>
            )}
        </div>
    );
}

const BlogEditor: React.FC<BlogEditorProps> = ({
    open,
    onClose,
    blog,
    categories,
    onSave,
}) => {
    const [formData, setFormData] = useState({
        title: '',
        slug: '',
        excerpt: '',
        content: '',
        featuredImage: '',
        image: [] as Array<{ url: string; caption?: string; alt?: string }>,
        author: 'admin',
        category: '',
        tags: [] as string[],
        status: 'draft' as 'draft' | 'published' | 'archived' | 'pending',
        featured: false,
        metaTitle: '',
        metaDescription: '',
        metaKeywords: [] as string[],
    });
    
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [autoGenerateSlug, setAutoGenerateSlug] = useState(true);
    const [activeTab, setActiveTab] = useState(0);
    const [imageUploading, setImageUploading] = useState(false);
    const [previewMode, setPreviewMode] = useState(false);
    const [newTag, setNewTag] = useState('');
    const [newKeyword, setNewKeyword] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const contentEditorRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (blog) {
            setFormData({
                title: blog.title || '',
                slug: blog.slug || '',
                excerpt: blog.excerpt || '',
                content: blog.content || '',
                featuredImage: blog.featuredImage || '',
                image: blog.image || [],
                author: blog.author || 'admin',
                category: blog.category || '',
                tags: blog.tags || [],
                status: blog.status || 'draft',
                featured: blog.featured || false,
                metaTitle: blog.metaTitle || '',
                metaDescription: blog.metaDescription || '',
                metaKeywords: blog.metaKeywords || [],
            });
        } else {
            setFormData({
                title: '',
                slug: '',
                excerpt: '',
                content: '',
                featuredImage: '',
                image: [],
                author: 'admin',
                category: '',
                tags: [],
                status: 'draft',
                featured: false,
                metaTitle: '',
                metaDescription: '',
                metaKeywords: [],
            });
        }
        setErrors({});
        setActiveTab(0);
        setPreviewMode(false);
        setNewTag('');
        setNewKeyword('');
    }, [blog, open]);

    const generateSlug = (text: string) => {
        return text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    };

    const calculateReadTime = (content: string) => {
        const wordsPerMinute = 200;
        const wordCount = content
            .replace(/<[^>]*>/g, '')
            .split(/\s+/)
            .filter(word => word.length > 0)
            .length;
        return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
    };

    const handleInputChange = (field: string, value: any) => {
        setFormData(prev => {
            const updated = { ...prev, [field]: value };
            
            // Auto-generate slug from title
            if (field === 'title' && autoGenerateSlug) {
                updated.slug = generateSlug(value);
            }
            
            // Auto-generate excerpt from content if not manually set
            if (field === 'content' && !prev.excerpt) {
                const plainText = value.replace(/<[^>]*>/g, '').trim();
                if (plainText.length > 0) {
                    updated.excerpt = plainText.substring(0, 150) + (plainText.length > 150 ? '...' : '');
                }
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

    const handleImageUpload = async (file: File, type: 'featured' | 'gallery') => {
        const formData = new FormData();
        formData.append('image', file);

        try {
            setImageUploading(true);
            const response = await api.post('/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            const imageUrl = response.data.url || response.data.data?.url;

            if (type === 'featured') {
                handleInputChange('featuredImage', imageUrl);
            } else {
                handleInputChange('image', [
                    ...formData.image,
                    { url: imageUrl, alt: file.name },
                ]);
            }

            toast.success('Image uploaded successfully');
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to upload image');
        } finally {
            setImageUploading(false);
        }
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, type: 'featured' | 'gallery') => {
        const file = event.target.files?.[0];
        if (file) {
            handleImageUpload(file, type);
        }
    };

    const handleAddTag = () => {
        if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
            handleInputChange('tags', [...formData.tags, newTag.trim()]);
            setNewTag('');
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        handleInputChange('tags', formData.tags.filter(tag => tag !== tagToRemove));
    };

    const handleAddKeyword = () => {
        if (newKeyword.trim() && !formData.metaKeywords.includes(newKeyword.trim())) {
            handleInputChange('metaKeywords', [...formData.metaKeywords, newKeyword.trim()]);
            setNewKeyword('');
        }
    };

    const handleRemoveKeyword = (keywordToRemove: string) => {
        handleInputChange('metaKeywords', formData.metaKeywords.filter(keyword => keyword !== keywordToRemove));
    };

    const handleRemoveGalleryImage = (index: number) => {
        handleInputChange('image', formData.image.filter((_, i) => i !== index));
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.title.trim()) {
            newErrors.title = 'Title is required';
        }

        if (!formData.slug.trim()) {
            newErrors.slug = 'Slug is required';
        } else if (!/^[a-z0-9-]+$/.test(formData.slug)) {
            newErrors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
        }

        if (!formData.content.trim()) {
            newErrors.content = 'Content is required';
        }

        if (!formData.category) {
            newErrors.category = 'Category is required';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) {
            toast.error('Please fix the validation errors');
            return;
        }

        setLoading(true);
        try {
            const submitData = {
                ...formData,
                readTime: calculateReadTime(formData.content),
            };

            if (blog) {
                await api.put(`/blogs/${blog._id}`, submitData);
                toast.success('Blog updated successfully');
            } else {
                await api.post('/blogs', submitData);
                toast.success('Blog created successfully');
            }
            onSave();
            onClose();
        } catch (error: any) {
            const errorMessage = error.response?.data?.error || 'Failed to save blog';
            toast.error(errorMessage);
            
            // Handle duplicate key errors
            if (errorMessage.includes('slug')) {
                setErrors(prev => ({ ...prev, slug: errorMessage }));
            }
        } finally {
            setLoading(false);
        }
    };

    const insertFormatting = (format: string) => {
        const textarea = contentEditorRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = formData.content.substring(start, end);
        let newText = '';
        let cursorOffset = 0;

        switch (format) {
            case 'bold':
                newText = `**${selectedText || 'bold text'}**`;
                cursorOffset = selectedText ? newText.length : 2;
                break;
            case 'italic':
                newText = `*${selectedText || 'italic text'}*`;
                cursorOffset = selectedText ? newText.length : 1;
                break;
            case 'underline':
                newText = `_${selectedText || 'underlined text'}_`;
                cursorOffset = selectedText ? newText.length : 1;
                break;
            case 'bullet-list':
                newText = `\n- ${selectedText || 'List item'}\n- List item 2\n- List item 3\n`;
                cursorOffset = 2;
                break;
            case 'numbered-list':
                newText = `\n1. ${selectedText || 'First item'}\n2. Second item\n3. Third item\n`;
                cursorOffset = 3;
                break;
            case 'quote':
                newText = `\n> ${selectedText || 'Blockquote text'}\n`;
                cursorOffset = 2;
                break;
            case 'code':
                newText = `\`\`\`\n${selectedText || 'code block'}\n\`\`\``;
                cursorOffset = selectedText ? newText.length : 4;
                break;
            case 'link':
                newText = `[${selectedText || 'Link text'}](url)`;
                cursorOffset = selectedText ? newText.length - 4 : 1;
                break;
            case 'image':
                newText = `![Alt text](image-url)`;
                cursorOffset = 2;
                break;
            default:
                return;
        }

        const newContent = formData.content.substring(0, start) + newText + formData.content.substring(end);
        handleInputChange('content', newContent);
        
        // Set cursor position
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
        }, 0);
    };

    const ToolbarButton = ({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) => (
        <Tooltip title={label}>
            <IconButton size="small" onClick={onClick}>
                {icon}
            </IconButton>
        </Tooltip>
    );

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="lg"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: '16px',
                    height: '90vh',
                },
            }}
        >
            <DialogTitle>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ArticleIcon sx={{ color: '#6366f1' }} />
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {blog ? 'Edit Blog' : 'Create New Blog'}
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                            size="small"
                            onClick={() => setPreviewMode(!previewMode)}
                            startIcon={previewMode ? <EditIcon /> : <PreviewIcon />}
                            sx={{ textTransform: 'none' }}
                        >
                            {previewMode ? 'Edit' : 'Preview'}
                        </Button>
                        <IconButton onClick={onClose} size="small">
                            <CloseIcon />
                        </IconButton>
                    </Box>
                </Box>
            </DialogTitle>

            <DialogContent dividers sx={{ p: 0 }}>
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs
                        value={activeTab}
                        onChange={(_, newValue) => setActiveTab(newValue)}
                        aria-label="blog editor tabs"
                    >
                        <Tab icon={<DescriptionIcon />} label="Content" />
                        <Tab icon={<ImageIcon />} label="Media" />
                        <Tab icon={<SettingsIcon />} label="SEO & Settings" />
                    </Tabs>
                </Box>

                <TabPanel value={activeTab} index={0}>
                    {!previewMode ? (
                        <Grid container spacing={3}>
                            <Grid size={{ xs: 12 }}>
                                <TextField
                                    fullWidth
                                    label="Title"
                                    value={formData.title}
                                    onChange={(e) => handleInputChange('title', e.target.value)}
                                    error={!!errors.title}
                                    helperText={errors.title}
                                    required
                                    size="small"
                                    placeholder="Enter blog title"
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                    fullWidth
                                    label="Slug"
                                    value={formData.slug}
                                    onChange={(e) => {
                                        setAutoGenerateSlug(false);
                                        handleInputChange('slug', e.target.value);
                                    }}
                                    error={!!errors.slug}
                                    helperText={errors.slug || 'URL-friendly identifier'}
                                    required
                                    size="small"
                                    InputProps={{
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <LinkIcon sx={{ fontSize: 16, color: '#9ca3af' }} />
                                            </InputAdornment>
                                        ),
                                        endAdornment: (
                                            <Tooltip title="Regenerate from title">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => {
                                                        setAutoGenerateSlug(true);
                                                        handleInputChange('slug', generateSlug(formData.title));
                                                    }}
                                                >
                                                    <RefreshIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        ),
                                    }}
                                    placeholder="blog-title"
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 6 }}>
                                <FormControl fullWidth size="small" error={!!errors.category}>
                                    <InputLabel>Category</InputLabel>
                                    <Select
                                        value={formData.category}
                                        onChange={(e) => handleInputChange('category', e.target.value)}
                                        label="Category"
                                    >
                                        {categories.map((cat) => (
                                            <MenuItem key={cat._id} value={cat.slug}>
                                                {cat.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                    {errors.category && (
                                        <FormHelperText>{errors.category}</FormHelperText>
                                    )}
                                </FormControl>
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                                <TextField
                                    fullWidth
                                    label="Excerpt"
                                    value={formData.excerpt}
                                    onChange={(e) => handleInputChange('excerpt', e.target.value)}
                                    multiline
                                    rows={2}
                                    size="small"
                                    placeholder="Brief summary of the blog post"
                                />
                            </Grid>
                            <Grid size={{ xs: 12 }}>   
                                <RichTextEditor
                                initialValue = {formData.content} onChange={(e) => handleInputChange('content', e)} />

                                {/* <Box sx={{ mb: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                    <ToolbarButton icon={<FormatBoldIcon />} label="Bold" onClick={() => insertFormatting('bold')} />
                                    <ToolbarButton icon={<FormatItalicIcon />} label="Italic" onClick={() => insertFormatting('italic')} />
                                    <ToolbarButton icon={<FormatUnderlinedIcon />} label="Underline" onClick={() => insertFormatting('underline')} />
                                    <ToolbarButton icon={<FormatListBulletedIcon />} label="Bullet List" onClick={() => insertFormatting('bullet-list')} />
                                    <ToolbarButton icon={<FormatListNumberedIcon />} label="Numbered List" onClick={() => insertFormatting('numbered-list')} />
                                    <ToolbarButton icon={<FormatQuoteIcon />} label="Quote" onClick={() => insertFormatting('quote')} />
                                    <ToolbarButton icon={<CodeIcon />} label="Code Block" onClick={() => insertFormatting('code')} />
                                    <ToolbarButton icon={<InsertLinkIcon />} label="Link" onClick={() => insertFormatting('link')} />
                                    <ToolbarButton icon={<InsertImageIcon />} label="Image" onClick={() => insertFormatting('image')} />
                                    <Box sx={{ flex: 1 }} />
                                    <ToolbarButton icon={<UndoIcon />} label="Undo" onClick={() => document.execCommand('undo')} />
                                    <ToolbarButton icon={<RedoIcon />} label="Redo" onClick={() => document.execCommand('redo')} />
                                </Box>
                                <TextField
                                    fullWidth
                                    label="Content"
                                    value={formData.content}
                                    onChange={(e) => handleInputChange('content', e.target.value)}
                                    error={!!errors.content}
                                    helperText={errors.content}
                                    required
                                    multiline
                                    rows={15}
                                    inputRef={contentEditorRef}
                                    placeholder="Write your blog content here... You can use Markdown formatting."
                                    sx={{
                                        '& .MuiOutlinedInput-root': {
                                            fontFamily: 'monospace',
                                            fontSize: '14px',
                                        },
                                    }}
                                />
                                <Typography variant="caption" sx={{ color: '#9ca3af', mt: 1, display: 'block' }}>
                                    Supports Markdown: **bold**, *italic*, `code`, [links](url), ![images](url), lists, and more.
                                </Typography> */}
                            </Grid>
                        </Grid>
                    ) : (
                        <Box>
                            <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
                                {formData.title || 'Blog Title'}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 2, mb: 3, color: '#6b7280', fontSize: '14px' }}>
                                <Typography variant="caption">
                                    By {formData.author} | {new Date().toLocaleDateString()}
                                </Typography>
                                <Typography variant="caption">
                                    {calculateReadTime(formData.content)} min read
                                </Typography>
                            </Box>
                            {formData.featuredImage && (
                                <img
                                    src={formData.featuredImage}
                                    alt={formData.title}
                                    style={{ width: '100%', maxHeight: 400, objectFit: 'cover', borderRadius: 8, marginBottom: 20 }}
                                />
                            )}
                            {formData.excerpt && (
                                <Typography variant="body1" sx={{ color: '#6b7280', mb: 3, fontStyle: 'italic' }}>
                                    {formData.excerpt}
                                </Typography>
                            )}
                            <Typography
                                variant="body1"
                                sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}
                            >
                                {formData.content}
                            </Typography>
                        </Box>
                    )}
                </TabPanel>

                <TabPanel value={activeTab} index={1}>
                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                                Featured Image
                            </Typography>
                            {formData.featuredImage ? (
                                <Card sx={{ mb: 2 }}>
                                    <CardMedia
                                        component="img"
                                        height="200"
                                        image={formData.featuredImage}
                                        alt="Featured"
                                        sx={{ objectFit: 'cover' }}
                                    />
                                    <Box sx={{ p: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                            Featured image
                                        </Typography>
                                        <Button
                                            size="small"
                                            color="error"
                                            startIcon={<DeleteIcon />}
                                            onClick={() => handleInputChange('featuredImage', '')}
                                        >
                                            Remove
                                        </Button>
                                    </Box>
                                </Card>
                            ) : (
                                <Button
                                    variant="outlined"
                                    startIcon={<CloudUploadIcon />}
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={imageUploading}
                                    sx={{ mb: 2 }}
                                >
                                    {imageUploading ? 'Uploading...' : 'Upload Featured Image'}
                                </Button>
                            )}
                            <input
                                type="file"
                                ref={fileInputRef}
                                hidden
                                accept="image/*"
                                onChange={(e) => handleFileSelect(e, 'featured')}
                            />
                            <TextField
                                fullWidth
                                label="Or enter image URL"
                                value={formData.featuredImage}
                                onChange={(e) => handleInputChange('featuredImage', e.target.value)}
                                size="small"
                                placeholder="https://example.com/image.jpg"
                                sx={{ mb: 3 }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Divider sx={{ mb: 3 }} />
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                                Gallery Images
                            </Typography>
                            <Grid container spacing={2} sx={{ mb: 2 }}>
                                {formData.image.map((img, index) => (
                                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                                        <Card>
                                            <CardMedia
                                                component="img"
                                                height="120"
                                                image={img.url}
                                                alt={img.alt || 'Gallery image'}
                                                sx={{ objectFit: 'cover' }}
                                            />
                                            <Box sx={{ p: 1 }}>
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    label="Caption"
                                                    value={img.caption || ''}
                                                    onChange={(e) => {
                                                        const updatedImages = [...formData.image];
                                                        updatedImages[index] = { ...img, caption: e.target.value };
                                                        handleInputChange('image', updatedImages);
                                                    }}
                                                    sx={{ mb: 1 }}
                                                />
                                                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                                    <Button
                                                        size="small"
                                                        color="error"
                                                        startIcon={<DeleteIcon />}
                                                        onClick={() => handleRemoveGalleryImage(index)}
                                                    >
                                                        Remove
                                                    </Button>
                                                </Box>
                                            </Box>
                                        </Card>
                                    </Grid>
                                ))}
                            </Grid>
                            <Button
                                variant="outlined"
                                startIcon={<CloudUploadIcon />}
                                onClick={() => fileInputRef.current?.click()}
                                disabled={imageUploading}
                            >
                                {imageUploading ? 'Uploading...' : 'Add Gallery Image'}
                            </Button>
                        </Grid>
                    </Grid>
                </TabPanel>

                <TabPanel value={activeTab} index={2}>
                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                label="Author"
                                value={formData.author}
                                onChange={(e) => handleInputChange('author', e.target.value)}
                                size="small"
                                sx={{ mb: 2 }}
                            />
                            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={formData.status}
                                    onChange={(e) => handleInputChange('status', e.target.value)}
                                    label="Status"
                                >
                                    <MenuItem value="draft">Draft</MenuItem>
                                    <MenuItem value="published">Published</MenuItem>
                                    <MenuItem value="pending">Pending</MenuItem>
                                    <MenuItem value="archived">Archived</MenuItem>
                                </Select>
                            </FormControl>
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={formData.featured}
                                        onChange={(e) => handleInputChange('featured', e.target.checked)}
                                        color="warning"
                                    />
                                }
                                label="Featured Blog"
                                sx={{ mb: 2 }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                Tags
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    placeholder="Add tag"
                                    value={newTag}
                                    onChange={(e) => setNewTag(e.target.value)}
                                    onKeyPress={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddTag();
                                        }
                                    }}
                                />
                                <Button
                                    variant="contained"
                                    size="small"
                                    onClick={handleAddTag}
                                    sx={{ backgroundColor: '#6366f1' }}
                                >
                                    <AddIcon />
                                </Button>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 3 }}>
                                {formData.tags.map((tag) => (
                                    <Chip
                                        key={tag}
                                        label={tag}
                                        onDelete={() => handleRemoveTag(tag)}
                                        size="small"
                                    />
                                ))}
                            </Box>
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Divider sx={{ mb: 2 }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                                SEO Metadata
                            </Typography>
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <TextField
                                fullWidth
                                label="Meta Title"
                                value={formData.metaTitle}
                                onChange={(e) => handleInputChange('metaTitle', e.target.value)}
                                size="small"
                                sx={{ mb: 2 }}
                                placeholder="SEO title (max 60 characters recommended)"
                                inputProps={{ maxLength: 200 }}
                            />
                            <TextField
                                fullWidth
                                label="Meta Description"
                                value={formData.metaDescription}
                                onChange={(e) => handleInputChange('metaDescription', e.target.value)}
                                multiline
                                rows={3}
                                size="small"
                                sx={{ mb: 2 }}
                                placeholder="SEO description (max 155 characters recommended)"
                                inputProps={{ maxLength: 500 }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                Meta Keywords
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    placeholder="Add keyword"
                                    value={newKeyword}
                                    onChange={(e) => setNewKeyword(e.target.value)}
                                    onKeyPress={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddKeyword();
                                        }
                                    }}
                                />
                                <Button
                                    variant="contained"
                                    size="small"
                                    onClick={handleAddKeyword}
                                    sx={{ backgroundColor: '#6366f1' }}
                                >
                                    <AddIcon />
                                </Button>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                {formData.metaKeywords.map((keyword) => (
                                    <Chip
                                        key={keyword}
                                        label={keyword}
                                        onDelete={() => handleRemoveKeyword(keyword)}
                                        size="small"
                                        variant="outlined"
                                    />
                                ))}
                            </Box>
                        </Grid>
                    </Grid>
                </TabPanel>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                    <Box>
                        {formData.title && (
                            <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                Read time: {calculateReadTime(formData.content)} min
                            </Typography>
                        )}
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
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
                            {blog ? 'Update Blog' : 'Create Blog'}
                        </Button>
                    </Box>
                </Box>
            </DialogActions>
        </Dialog>
    );
};

export default BlogEditor;
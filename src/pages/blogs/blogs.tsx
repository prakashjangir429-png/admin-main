// BlogManagement.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    TextField,
    Button,
    IconButton,
    Tooltip,
    Chip,
    CircularProgress,
    InputAdornment,
    TableSortLabel,
    Card,
    CardContent,
    CardMedia,
    Grid,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Box,
    Typography,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Switch,
    FormControlLabel,
    LinearProgress,
    Avatar,
    Divider,
    Skeleton,
    Alert,
    Breadcrumbs,
    Link,
    Stack,
    Badge,
    AvatarGroup,
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
    Visibility as VisibilityIcon,
    Publish as PublishIcon,
    Unpublished as UnpublishedIcon,
    Star as StarIcon,
    StarBorder as StarBorderIcon,
    TrendingUp as TrendingUpIcon,
    Dashboard as DashboardIcon,
    ViewList as ViewListIcon,
    Archive as ArchiveIcon,
    FilterList as FilterListIcon,
    Schedule as ScheduleIcon,
    MoreVert as MoreVertIcon,
    ThumbUp as ThumbUpIcon,
    RemoveRedEye as RemoveRedEyeIcon,
    Timer as TimerIcon,
    Category as CategoryIcon,
    Article as ArticleIcon,
    CheckCircle as CheckCircleIcon,
    Cancel as CancelIcon,
    Folder as FolderIcon,
    FolderOpen as FolderOpenIcon,
    Link as LinkIcon,
    Language as LanguageIcon,
    Sort as SortIcon,
    Clear as ClearIcon,
    Info as InfoIcon,
    Warning as WarningIcon,
    NewReleases as NewReleasesIcon,
    LocalOffer as LocalOfferIcon,
    Image as ImageIcon,
    FormatListBulleted as FormatListBulletedIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import api from '../../axiosInstance';
import BlogEditor from './blogEditor';

type ViewMode = 'grid' | 'table';
type Order = 'asc' | 'desc';
type OrderBy = 'title' | 'createdAt' | 'updatedAt' | 'views' | 'likes' | 'readTime' | 'status';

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

interface BlogStats {
    total: number;
    published: number;
    draft: number;
    archived: number;
    pending: number;
    featured: number;
    totalViews: number;
    totalLikes: number;
    categoryStats: Array<{ _id: string; count: number }>;
}

interface Category {
    _id: string;
    name: string;
    slug: string;
    isActive: boolean;
}

const BlogManagement: React.FC = () => {
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [openEditor, setOpenEditor] = useState(false);
    const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
    const [stats, setStats] = useState<BlogStats>({
        total: 0,
        published: 0,
        draft: 0,
        archived: 0,
        pending: 0,
        featured: 0,
        totalViews: 0,
        totalLikes: 0,
        categoryStats: [],
    });

    // Table/Grid state
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(12);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('draft');
    const [featuredFilter, setFeaturedFilter] = useState<string>('all');
    const [order, setOrder] = useState<Order>('desc');
    const [orderBy, setOrderBy] = useState<OrderBy>('createdAt');
    const [selectedBlog, setSelectedBlog] = useState<Blog | null>(null);
    const [showDetailsDialog, setShowDetailsDialog] = useState(false);

    useEffect(() => {
        loadBlogs();
        loadCategories();
        loadStats();
    }, []);

    const loadBlogs = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/blogs?limit=200&status=${statusFilter}`);
            const data = response.data.data || [];
            setBlogs(data);
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to load blogs');
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const response = await api.get('/blog-categories?limit=100&isActive=true');
            setCategories(response.data.data || []);
        } catch (error: any) {
            console.error('Failed to load categories', error);
        }
    };

    const loadStats = async () => {
        try {
            const response = await api.get('/blogs/stats');
            setStats(response.data.data || {
                total: 0,
                published: 0,
                draft: 0,
                archived: 0,
                pending: 0,
                featured: 0,
                totalViews: 0,
                totalLikes: 0,
                categoryStats: [],
            });
        } catch (error: any) {
            console.error('Failed to load stats', error);
        }
    };

    const handleDelete = async (blog: Blog) => {
        const result = await Swal.fire({
            title: 'Delete Blog?',
            text: `"${blog.title}" will be permanently deleted. This action cannot be undone.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!',
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/blogs/${blog._id}`);
                toast.success('Blog deleted successfully');
                loadBlogs();
                loadStats();
            } catch (error: any) {
                toast.error(error.response?.data?.error || 'Failed to delete blog');
            }
        }
    };

    const handleStatusChange = async (blog: Blog, newStatus: string) => {
        try {
            await api.patch(`/blogs/${blog._id}/status`, { status: newStatus });
            toast.success(`Blog status changed to ${newStatus}`);
            loadBlogs();
            loadStats();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to update status');
        }
    };

    const handleToggleFeatured = async (blog: Blog) => {
        try {
            await api.put(`/blogs/${blog._id}`, {
                featured: !blog.featured,
            });
            toast.success(`Blog ${blog.featured ? 'removed from' : 'marked as'} featured`);
            loadBlogs();
            loadStats();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to update featured status');
        }
    };

    const handleToggleLike = async (blog: Blog) => {
        try {
            await api.post(`/blogs/${blog._id}/like`);
            loadBlogs();
            loadStats();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to toggle like');
        }
    };

    // Filtering and sorting
    const filteredBlogs = blogs
        .filter(blog => {
            const matchesSearch = searchTerm === '' ||
                blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                blog.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (blog.excerpt && blog.excerpt.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (blog.tags && blog.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())));

            const matchesCategory = categoryFilter === 'all' || blog.category === categoryFilter;
            const matchesFeatured = featuredFilter === 'all' ||
                (featuredFilter === 'featured' && blog.featured) ||
                (featuredFilter === 'not-featured' && !blog.featured);

            return matchesSearch && matchesCategory && matchesFeatured;
        })
        .sort((a, b) => {
            const multiplier = order === 'asc' ? 1 : -1;
            switch (orderBy) {
                case 'title':
                    return multiplier * a.title.localeCompare(b.title);
                case 'createdAt':
                    return multiplier * (new Date(a.createdAt || '').getTime() - new Date(b.createdAt || '').getTime());
                case 'updatedAt':
                    return multiplier * (new Date(a.updatedAt || '').getTime() - new Date(b.updatedAt || '').getTime());
                case 'views':
                    return multiplier * ((a.views || 0) - (b.views || 0));
                case 'likes':
                    return multiplier * ((a.likes || 0) - (b.likes || 0));
                case 'readTime':
                    return multiplier * ((a.readTime || 0) - (b.readTime || 0));
                case 'status':
                    return multiplier * a.status.localeCompare(b.status);
                default:
                    return 0;
            }
        });

    const paginatedBlogs = filteredBlogs.slice(
        page * rowsPerPage,
        page * rowsPerPage + rowsPerPage
    );

    const getStatusColor = (status: string) => {
        const colors: Record<string, 'success' | 'warning' | 'error' | 'default' | 'info'> = {
            published: 'success',
            draft: 'warning',
            archived: 'default',
            pending: 'info',
        };
        return colors[status] || 'default';
    };

    const getCategoryName = (categorySlug: string) => {
        const category = categories.find(cat => cat.slug === categorySlug);
        return category ? category.name : categorySlug;
    };

    // Statistics Cards
    const StatsCards = () => (
        <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={2}>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ bgcolor: '#6366f1', width: 40, height: 40 }}>
                                <ArticleIcon fontSize="small" />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700, fontSize: '1.2rem' }}>
                                    {stats.total}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Total Blogs
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.05 }}>
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ bgcolor: '#10b981', width: 40, height: 40 }}>
                                <CheckCircleIcon fontSize="small" />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700, fontSize: '1.2rem' }}>
                                    {stats.published}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Published
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ bgcolor: '#f59e0b', width: 40, height: 40 }}>
                                <ScheduleIcon fontSize="small" />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700, fontSize: '1.2rem' }}>
                                    {stats.draft}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Drafts
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.15 }}>
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ bgcolor: '#ef4444', width: 40, height: 40 }}>
                                <StarIcon fontSize="small" />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700, fontSize: '1.2rem' }}>
                                    {stats.featured}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Featured
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.2 }}>
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ bgcolor: '#3b82f6', width: 40, height: 40 }}>
                                <RemoveRedEyeIcon fontSize="small" />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700, fontSize: '1.2rem' }}>
                                    {stats.totalViews.toLocaleString()}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Total Views
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.25 }}>
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ bgcolor: '#8b5cf6', width: 40, height: 40 }}>
                                <ThumbUpIcon fontSize="small" />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700, fontSize: '1.2rem' }}>
                                    {stats.totalLikes.toLocaleString()}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Total Likes
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
        </Grid>
    );

    // Grid View
    const GridView = () => (
        <Grid container spacing={3}>
            {paginatedBlogs.map((blog, index) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={blog._id}>
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                    >
                        <Card
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                transition: 'all 0.3s ease',
                                position: 'relative',
                                overflow: 'visible',
                                '&:hover': {
                                    transform: 'translateY(-4px)',
                                    boxShadow: '0 12px 24px -12px rgba(0,0,0,0.3)',
                                },
                            }}
                        >
                            {/* Status Badge */}
                            <Box sx={{ position: 'absolute', top: -8, right: 16, zIndex: 2 }}>
                                <Chip
                                    label={blog.status}
                                    size="small"
                                    color={getStatusColor(blog.status)}
                                    sx={{ fontWeight: 600, textTransform: 'capitalize' }}
                                />
                            </Box>

                            {/* Featured Image */}
                            {blog.featuredImage ? (
                                <CardMedia
                                    component="img"
                                    height="160"
                                    image={blog.featuredImage}
                                    alt={blog.title}
                                    sx={{ objectFit: 'cover' }}
                                />
                            ) : (
                                <Box
                                    sx={{
                                        height: 160,
                                        bgcolor: '#f3f4f6',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <ArticleIcon sx={{ fontSize: 48, color: '#d1d5db' }} />
                                </Box>
                            )}

                            <CardContent sx={{ flex: 1, pb: 1 }}>
                                {/* Featured Badge */}
                                {blog.featured && (
                                    <Chip
                                        icon={<StarIcon sx={{ fontSize: 14 }} />}
                                        label="Featured"
                                        size="small"
                                        color="warning"
                                        sx={{ mb: 1 }}
                                    />
                                )}

                                <Typography
                                    variant="subtitle1"
                                    sx={{
                                        fontWeight: 600,
                                        fontSize: '14px',
                                        mb: 1,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        lineHeight: 1.3,
                                    }}
                                >
                                    {blog.title}
                                </Typography>

                                {/* Category */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                    <CategoryIcon sx={{ fontSize: 14, color: '#9ca3af' }} />
                                    <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                        {getCategoryName(blog.category)}
                                    </Typography>
                                </Box>

                                {/* Tags */}
                                {blog.tags && blog.tags.length > 0 && (
                                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                                        {blog.tags.slice(0, 3).map((tag, idx) => (
                                            <Chip
                                                key={idx}
                                                label={tag}
                                                size="small"
                                                variant="outlined"
                                                sx={{ fontSize: '10px' }}
                                            />
                                        ))}
                                        {blog.tags.length > 3 && (
                                            <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                                +{blog.tags.length - 3}
                                            </Typography>
                                        )}
                                    </Box>
                                )}

                                {/* Stats */}
                                <Box sx={{ display: 'flex', gap: 1.5, color: '#9ca3af', fontSize: '11px' }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        <RemoveRedEyeIcon sx={{ fontSize: 13 }} />
                                        {blog.views || 0}
                                    </Box>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        <ThumbUpIcon sx={{ fontSize: 13 }} />
                                        {blog.likes || 0}
                                    </Box>
                                    {blog.readTime > 0 && (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            <TimerIcon sx={{ fontSize: 13 }} />
                                            {blog.readTime}m
                                        </Box>
                                    )}
                                </Box>
                            </CardContent>

                            {/* Actions */}
                            <Box
                                sx={{
                                    p: 1.5,
                                    pt: 0,
                                    display: 'flex',
                                    gap: 0.5,
                                    justifyContent: 'flex-end',
                                    borderTop: '1px solid',
                                    borderColor: 'divider',
                                    flexWrap: 'wrap',
                                }}
                            >
                                <Tooltip title="View">
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setSelectedBlog(blog);
                                            setShowDetailsDialog(true);
                                        }}
                                    >
                                        <VisibilityIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title={blog.featured ? 'Remove Featured' : 'Mark Featured'}>
                                    <IconButton
                                        size="small"
                                        onClick={() => handleToggleFeatured(blog)}
                                        color={blog.featured ? 'warning' : 'default'}
                                    >
                                        {blog.featured ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                                    </IconButton>
                                </Tooltip>
                                {blog.status === 'draft' && (
                                    <Tooltip title="Publish">
                                        <IconButton
                                            size="small"
                                            onClick={() => handleStatusChange(blog, 'published')}
                                            color="success"
                                        >
                                            <PublishIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                )}
                                {blog.status === 'published' && (
                                    <Tooltip title="Unpublish">
                                        <IconButton
                                            size="small"
                                            onClick={() => handleStatusChange(blog, 'draft')}
                                            color="warning"
                                        >
                                            <UnpublishedIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                )}
                                <Tooltip title="Edit">
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setEditingBlog(blog);
                                            setOpenEditor(true);
                                        }}
                                        sx={{ color: '#6366f1' }}
                                    >
                                        <EditIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete">
                                    <IconButton
                                        size="small"
                                        onClick={() => handleDelete(blog)}
                                        sx={{ color: '#ef4444' }}
                                    >
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </Box>
                        </Card>
                    </motion.div>
                </Grid>
            ))}
        </Grid>
    );

    // Table View
    const TableView = () => (
        <TableContainer component={Paper} sx={{ borderRadius: '16px' }}>
            <Table size="small">
                <TableHead>
                    <TableRow sx={{ backgroundColor: '#f9fafb' }}>
                        <TableCell sx={{ fontWeight: 600 }}>Article</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Category</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Featured</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                            <TableSortLabel
                                active={orderBy === 'views'}
                                direction={orderBy === 'views' ? order : 'asc'}
                                onClick={() => {
                                    setOrder(orderBy === 'views' && order === 'asc' ? 'desc' : 'asc');
                                    setOrderBy('views');
                                }}
                            >
                                Stats
                            </TableSortLabel>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                            <TableSortLabel
                                active={orderBy === 'createdAt'}
                                direction={orderBy === 'createdAt' ? order : 'asc'}
                                onClick={() => {
                                    setOrder(orderBy === 'createdAt' && order === 'asc' ? 'desc' : 'asc');
                                    setOrderBy('createdAt');
                                }}
                            >
                                Created
                            </TableSortLabel>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>Actions</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {paginatedBlogs.map((blog) => (
                        <TableRow key={blog._id} hover>
                            <TableCell>
                                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                    {blog.featuredImage ? (
                                        <Avatar
                                            variant="rounded"
                                            src={blog.featuredImage}
                                            sx={{ width: 48, height: 48 }}
                                        />
                                    ) : (
                                        <Avatar variant="rounded" sx={{ width: 48, height: 48, backgroundColor: '#e5e7eb' }}>
                                            <ArticleIcon sx={{ color: '#9ca3af' }} />
                                        </Avatar>
                                    )}
                                    <Box>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                fontWeight: 600,
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                display: '-webkit-box',
                                                WebkitLineClamp: 1,
                                                WebkitBoxOrient: 'vertical',
                                            }}
                                        >
                                            {blog.title}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#9ca3af', fontFamily: 'monospace' }}>
                                            /{blog.slug}
                                        </Typography>
                                    </Box>
                                </Box>
                            </TableCell>
                            <TableCell>
                                <Chip
                                    label={getCategoryName(blog.category)}
                                    size="small"
                                    variant="outlined"
                                />
                            </TableCell>
                            <TableCell>
                                <Chip
                                    label={blog.status}
                                    size="small"
                                    color={getStatusColor(blog.status)}
                                    sx={{ textTransform: 'capitalize' }}
                                />
                            </TableCell>
                            <TableCell>
                                {blog.featured ? (
                                    <Chip icon={<StarIcon sx={{ fontSize: 14 }} />} label="Featured" size="small" color="warning" />
                                ) : (
                                    <Typography variant="caption" sx={{ color: '#d1d5db' }}>-</Typography>
                                )}
                            </TableCell>
                            <TableCell>
                                <Box sx={{ display: 'flex', gap: 1, fontSize: '11px', color: '#6b7280' }}>
                                    <Tooltip title="Views">
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                                            <RemoveRedEyeIcon sx={{ fontSize: 13 }} />
                                            {blog.views || 0}
                                        </Box>
                                    </Tooltip>
                                    <Tooltip title="Likes">
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                                            <ThumbUpIcon sx={{ fontSize: 13 }} />
                                            {blog.likes || 0}
                                        </Box>
                                    </Tooltip>
                                    {blog.readTime > 0 && (
                                        <Tooltip title="Read time">
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                                                <TimerIcon sx={{ fontSize: 13 }} />
                                                {blog.readTime}m
                                            </Box>
                                        </Tooltip>
                                    )}
                                </Box>
                            </TableCell>
                            <TableCell>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    {new Date(blog.createdAt || '').toLocaleDateString()}
                                </Typography>
                            </TableCell>
                            <TableCell align="right">
                                <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                                    <Tooltip title="View">
                                        <IconButton
                                            size="small"
                                            onClick={() => {
                                                setSelectedBlog(blog);
                                                setShowDetailsDialog(true);
                                            }}
                                        >
                                            <VisibilityIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Edit">
                                        <IconButton
                                            size="small"
                                            onClick={() => {
                                                setEditingBlog(blog);
                                                setOpenEditor(true);
                                            }}
                                        >
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete">
                                        <IconButton
                                            size="small"
                                            onClick={() => handleDelete(blog)}
                                            sx={{ color: '#ef4444' }}
                                        >
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );

    return (
        <div>
            {/* Header */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                    Blog Management
                </Typography>
                <Typography variant="body2" sx={{ color: '#6b7280' }}>
                    Create, manage, and publish your blog articles
                </Typography>
            </Box>

            {/* Statistics Cards */}
            <StatsCards />

            {/* Filters and Actions */}
            <Paper sx={{ p: 2, mb: 3, borderRadius: '12px' }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} md={3}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Search blogs..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon />
                                    </InputAdornment>
                                ),
                            }}
                        />
                    </Grid>
                    <Grid item xs={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Category</InputLabel>
                            <Select
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                label="Category"
                            >
                                <MenuItem value="all">All</MenuItem>
                                {categories.map((cat) => (
                                    <MenuItem key={cat._id} value={cat.slug}>
                                        {cat.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    loadBlogs();
                                }}
                                label="Status"
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="published">Published</MenuItem>
                                <MenuItem value="draft">Draft</MenuItem>
                                <MenuItem value="pending">Pending</MenuItem>
                                <MenuItem value="archived">Archived</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Featured</InputLabel>
                            <Select
                                value={featuredFilter}
                                onChange={(e) => setFeaturedFilter(e.target.value)}
                                label="Featured"
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="featured">Featured</MenuItem>
                                <MenuItem value="not-featured">Not Featured</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={3} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                        <Tooltip title="Grid View">
                            <IconButton
                                onClick={() => setViewMode('grid')}
                                color={viewMode === 'grid' ? 'primary' : 'default'}
                            >
                                <DashboardIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Table View">
                            <IconButton
                                onClick={() => setViewMode('table')}
                                color={viewMode === 'table' ? 'primary' : 'default'}
                            >
                                <ViewListIcon />
                            </IconButton>
                        </Tooltip>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => {
                                setEditingBlog(null);
                                setOpenEditor(true);
                            }}
                            sx={{
                                backgroundColor: '#6366f1',
                                '&:hover': { backgroundColor: '#4f46e5' },
                                borderRadius: '12px',
                                textTransform: 'none',
                                px: 3,
                                ml: 1,
                            }}
                        >
                            Create Blog
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {/* Content */}
            {loading ? (
                <Grid container spacing={3}>
                    {[...Array(8)].map((_, index) => (
                        <Grid size={{ xs: 6, md: 2 }} key={index}>
                            <Card sx={{ borderRadius: '16px' }}>
                                <Skeleton variant="rectangular" height={160} />
                                <CardContent>
                                    <Skeleton variant="text" />
                                    <Skeleton variant="text" width="60%" />
                                    <Skeleton variant="text" width="80%" />
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            ) : filteredBlogs.length === 0 ? (
                <Paper sx={{ p: 8, textAlign: 'center', borderRadius: '16px' }}>
                    <ArticleIcon sx={{ fontSize: 64, color: '#d1d5db', mb: 2 }} />
                    <Typography variant="h6" sx={{ color: '#6b7280', mb: 1 }}>
                        No blogs found
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#9ca3af', mb: 2 }}>
                        {searchTerm || categoryFilter !== 'all' || statusFilter !== 'all'
                            ? 'Try adjusting your filters'
                            : 'Create your first blog article to get started'}
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => {
                            setEditingBlog(null);
                            setOpenEditor(true);
                        }}
                        sx={{
                            backgroundColor: '#6366f1',
                            '&:hover': { backgroundColor: '#4f46e5' },
                            textTransform: 'none',
                        }}
                    >
                        Create Blog Article
                    </Button>
                </Paper>
            ) : (
                <>
                    <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ color: '#6b7280' }}>
                            Showing {filteredBlogs.length} articles
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                            <Chip
                                label={`Published: ${blogs.filter(b => b.status === 'published').length}`}
                                size="small"
                                color="success"
                                variant="outlined"
                            />
                            <Chip
                                label={`Draft: ${blogs.filter(b => b.status === 'draft').length}`}
                                size="small"
                                color="warning"
                                variant="outlined"
                            />
                            <Chip
                                label={`Featured: ${blogs.filter(b => b.featured).length}`}
                                size="small"
                                color="info"
                                variant="outlined"
                            />
                        </Box>
                    </Box>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={viewMode}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.2 }}
                        >
                            {viewMode === 'grid' ? <GridView /> : <TableView />}
                        </motion.div>
                    </AnimatePresence>

                    {filteredBlogs.length > rowsPerPage && (
                        <TablePagination
                            component="div"
                            count={filteredBlogs.length}
                            page={page}
                            onPageChange={(_, newPage) => setPage(newPage)}
                            rowsPerPage={rowsPerPage}
                            onRowsPerPageChange={(e) => {
                                setRowsPerPage(parseInt(e.target.value, 10));
                                setPage(0);
                            }}
                            rowsPerPageOptions={[12, 24, 36, 48]}
                            sx={{ mt: 2 }}
                        />
                    )}
                </>
            )}

            {/* Blog Editor */}
            <BlogEditor
                open={openEditor}
                onClose={() => setOpenEditor(false)}
                blog={editingBlog}
                categories={categories}
                onSave={() => {
                    loadBlogs();
                    loadStats();
                }}
            />

            {/* Blog Details Dialog */}
            <Dialog
                open={showDetailsDialog}
                onClose={() => setShowDetailsDialog(false)}
                maxWidth="md"
                fullWidth
            >
                {selectedBlog && (
                    <>
                        <DialogTitle>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <ArticleIcon sx={{ color: '#6366f1' }} />
                                Blog Details
                            </Box>
                        </DialogTitle>
                        <DialogContent dividers>
                            {selectedBlog.featuredImage && (
                                <img
                                    src={selectedBlog.featuredImage}
                                    alt={selectedBlog.title}
                                    style={{ width: '100%', maxHeight: 300, objectFit: 'cover', borderRadius: 8, marginBottom: 16 }}
                                />
                            )}
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                                {selectedBlog.title}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#9ca3af', fontFamily: 'monospace', display: 'block', mb: 2 }}>
                                /{selectedBlog.slug}
                            </Typography>

                            {selectedBlog.excerpt && (
                                <Typography variant="body2" sx={{ color: '#6b7280', mb: 2 }}>
                                    {selectedBlog.excerpt}
                                </Typography>
                            )}

                            <Divider sx={{ my: 2 }} />

                            <Grid container spacing={2}>
                                <Grid item xs={4}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Status
                                    </Typography>
                                    <Box>
                                        <Chip
                                            label={selectedBlog.status}
                                            size="small"
                                            color={getStatusColor(selectedBlog.status)}
                                            sx={{ textTransform: 'capitalize' }}
                                        />
                                    </Box>
                                </Grid>
                                <Grid item xs={4}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Category
                                    </Typography>
                                    <Box>
                                        <Chip
                                            label={getCategoryName(selectedBlog.category)}
                                            size="small"
                                            variant="outlined"
                                        />
                                    </Box>
                                </Grid>
                                <Grid item xs={4}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Author
                                    </Typography>
                                    <Typography variant="body2">
                                        {selectedBlog.author || 'N/A'}
                                    </Typography>
                                </Grid>
                                <Grid item xs={4}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Views
                                    </Typography>
                                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        <RemoveRedEyeIcon sx={{ fontSize: 16 }} />
                                        {selectedBlog.views || 0}
                                    </Typography>
                                </Grid>
                                <Grid item xs={4}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Likes
                                    </Typography>
                                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        <ThumbUpIcon sx={{ fontSize: 16 }} />
                                        {selectedBlog.likes || 0}
                                    </Typography>
                                </Grid>
                                <Grid item xs={4}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Read Time
                                    </Typography>
                                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        <TimerIcon sx={{ fontSize: 16 }} />
                                        {selectedBlog.readTime || 0} min
                                    </Typography>
                                </Grid>
                            </Grid>

                            {selectedBlog.tags && selectedBlog.tags.length > 0 && (
                                <>
                                    <Divider sx={{ my: 2 }} />
                                    <Typography variant="caption" sx={{ color: '#9ca3af', mb: 1, display: 'block' }}>
                                        Tags
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                        {selectedBlog.tags.map((tag, idx) => (
                                            <Chip key={idx} label={tag} size="small" />
                                        ))}
                                    </Box>
                                </>
                            )}

                            <Divider sx={{ my: 2 }} />

                            <Grid container spacing={2}>
                                <Grid item xs={6}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Created At
                                    </Typography>
                                    <Typography variant="body2">
                                        {new Date(selectedBlog.createdAt || '').toLocaleString()}
                                    </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Last Updated
                                    </Typography>
                                    <Typography variant="body2">
                                        {new Date(selectedBlog.updatedAt || '').toLocaleString()}
                                    </Typography>
                                </Grid>
                            </Grid>
                        </DialogContent>
                        <DialogActions>
                            <Button
                                startIcon={<EditIcon />}
                                onClick={() => {
                                    setEditingBlog(selectedBlog);
                                    setOpenEditor(true);
                                    setShowDetailsDialog(false);
                                }}
                                color="primary"
                            >
                                Edit
                            </Button>
                            <Button onClick={() => setShowDetailsDialog(false)}>
                                Close
                            </Button>
                        </DialogActions>
                    </>
                )}
            </Dialog>
        </div>
    );
};

export default BlogManagement;
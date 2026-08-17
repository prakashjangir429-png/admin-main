// BlogCategoryManagement.tsx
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
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
    Category as CategoryIcon,
    Dashboard as DashboardIcon,
    ViewList as ViewListIcon,
    FilterList as FilterListIcon,
    MoreVert as MoreVertIcon,
    CheckCircle as CheckCircleIcon,
    Cancel as CancelIcon,
    Article as ArticleIcon,
    Folder as FolderIcon,
    FolderOpen as FolderOpenIcon,
    Visibility as VisibilityIcon,
    VisibilityOff as VisibilityOffIcon,
    Restore as RestoreIcon,
    DeleteForever as DeleteForeverIcon,
    Link as LinkIcon,
    Language as LanguageIcon,
    Schedule as ScheduleIcon,
    TrendingUp as TrendingUpIcon,
    Star as StarIcon,
    StarBorder as StarBorderIcon,
    LocalOffer as LocalOfferIcon,
    Sort as SortIcon,
    Clear as ClearIcon,
    Info as InfoIcon,
    Warning as WarningIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import api from '../../axiosInstance';
import BlogCategoryEditor from './blogCategoryEditor';

type ViewMode = 'grid' | 'table';
type Order = 'asc' | 'desc';
type OrderBy = 'name' | 'createdAt' | 'updatedAt' | 'blogCount';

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

interface CategoryStats {
    total: number;
    active: number;
    inactive: number;
    totalBlogs: number;
    averageBlogsPerCategory: number;
    mostUsedCategory: { name: string; count: number } | null;
}

const BlogCategoryManagement: React.FC = () => {
    const [categories, setCategories] = useState<BlogCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [openEditor, setOpenEditor] = useState(false);
    const [editingCategory, setEditingCategory] = useState<BlogCategory | null>(null);
    const [stats, setStats] = useState<CategoryStats>({
        total: 0,
        active: 0,
        inactive: 0,
        totalBlogs: 0,
        averageBlogsPerCategory: 0,
        mostUsedCategory: null,
    });

    // Table/Grid state
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(12);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [order, setOrder] = useState<Order>('desc');
    const [orderBy, setOrderBy] = useState<OrderBy>('createdAt');
    const [selectedCategory, setSelectedCategory] = useState<BlogCategory | null>(null);
    const [showDetailsDialog, setShowDetailsDialog] = useState(false);

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            setLoading(true);
            const response = await api.get('/blog-categories?limit=200');
            const data = response.data.data || [];
            setCategories(data);
            calculateStats(data);
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to load categories');
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (categoriesData: BlogCategory[]) => {
        const totalBlogs = categoriesData.reduce((sum, cat) => sum + (cat.blogCount || 0), 0);
        const activeCategories = categoriesData.filter(cat => cat.isActive);
        const mostUsed = categoriesData.reduce<BlogCategory | null>((max, cat) => {
            if (!max || (cat.blogCount || 0) > (max.blogCount || 0)) {
                return cat;
            }
            return max;
        }, null);

        setStats({
            total: categoriesData.length,
            active: activeCategories.length,
            inactive: categoriesData.length - activeCategories.length,
            totalBlogs,
            averageBlogsPerCategory: categoriesData.length > 0 ? Math.round(totalBlogs / categoriesData.length) : 0,
            mostUsedCategory: mostUsed && mostUsed.blogCount ? { name: mostUsed.name, count: mostUsed.blogCount } : null,
        });
    };

    const handleDelete = async (category: BlogCategory) => {
        if (category.blogCount && category.blogCount > 0) {
            Swal.fire({
                title: 'Cannot Delete Category',
                text: `This category has ${category.blogCount} blog(s) assigned to it. Please reassign them first.`,
                icon: 'warning',
                confirmButtonColor: '#6366f1',
            });
            return;
        }

        const result = await Swal.fire({
            title: 'Delete Category?',
            text: `"${category.name}" will be soft deleted and can be restored later.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!',
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/blog-categories/${category._id}`);
                toast.success('Category deleted successfully');
                loadCategories();
            } catch (error: any) {
                toast.error(error.response?.data?.error || 'Failed to delete category');
            }
        }
    };

    const handlePermanentDelete = async (category: BlogCategory) => {
        const result = await Swal.fire({
            title: 'Permanently Delete Category?',
            text: `"${category.name}" will be permanently deleted. This action cannot be undone!`,
            icon: 'error',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete permanently!',
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/blog-categories/${category._id}/permanent`);
                toast.success('Category permanently deleted');
                loadCategories();
            } catch (error: any) {
                toast.error(error.response?.data?.error || 'Failed to delete category');
            }
        }
    };

    const handleToggleStatus = async (category: BlogCategory) => {
        try {
            await api.put(`/blog-categories/${category._id}`, {
                isActive: !category.isActive,
            });
            toast.success(`Category ${category.isActive ? 'deactivated' : 'activated'} successfully`);
            loadCategories();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to update category');
        }
    };

    const handleRestore = async (category: BlogCategory) => {
        try {
            await api.put(`/blog-categories/${category._id}`, {
                isActive: true,
            });
            toast.success('Category restored successfully');
            loadCategories();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to restore category');
        }
    };

    // Filtering and sorting
    const filteredCategories = categories
        .filter(category => {
            const matchesSearch = searchTerm === '' ||
                category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                category.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (category.excerpt && category.excerpt.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchesStatus = statusFilter === 'all' ||
                (statusFilter === 'active' && category.isActive) ||
                (statusFilter === 'inactive' && !category.isActive);

            return matchesSearch && matchesStatus;
        })
        .sort((a, b) => {
            const multiplier = order === 'asc' ? 1 : -1;
            switch (orderBy) {
                case 'name':
                    return multiplier * a.name.localeCompare(b.name);
                case 'createdAt':
                    return multiplier * (new Date(a.createdAt || '').getTime() - new Date(b.createdAt || '').getTime());
                case 'updatedAt':
                    return multiplier * (new Date(a.updatedAt || '').getTime() - new Date(b.updatedAt || '').getTime());
                case 'blogCount':
                    return multiplier * ((a.blogCount || 0) - (b.blogCount || 0));
                default:
                    return 0;
            }
        });

    const paginatedCategories = filteredCategories.slice(
        page * rowsPerPage,
        page * rowsPerPage + rowsPerPage
    );

    // Statistics Cards
    const StatsCards = () => (
        <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                >
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: '#6366f1', width: 48, height: 48 }}>
                                <CategoryIcon />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                                    {stats.total}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Total Categories
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                >
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: '#10b981', width: 48, height: 48 }}>
                                <CheckCircleIcon />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                                    {stats.active}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Active Categories
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                >
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: '#f59e0b', width: 48, height: 48 }}>
                                <ArticleIcon />
                            </Avatar>
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                                    {stats.totalBlogs}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    Total Blog Posts
                                </Typography>
                            </Box>
                        </Box>
                    </Card>
                </motion.div>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.3 }}
                >
                    <Card sx={{ borderRadius: '16px', p: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: '#ef4444', width: 48, height: 48 }}>
                                <TrendingUpIcon />
                            </Avatar>
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '0.9rem' }}>
                                    {stats.mostUsedCategory ? stats.mostUsedCategory.name : 'N/A'}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    {stats.mostUsedCategory ? `${stats.mostUsedCategory.count} blogs` : 'Most Used Category'}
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
            {paginatedCategories.map((category, index) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={category._id}>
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
                            <Box
                                sx={{
                                    position: 'absolute',
                                    top: -8,
                                    right: 16,
                                    zIndex: 2,
                                }}
                            >
                                <Chip
                                    label={category.isActive ? 'Active' : 'Inactive'}
                                    size="small"
                                    color={category.isActive ? 'success' : 'default'}
                                    sx={{ fontWeight: 600, textTransform: 'capitalize' }}
                                />
                            </Box>

                            <CardContent sx={{ flex: 1, pb: 1 }}>
                                {/* Icon and Name */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                                    <Avatar
                                        sx={{
                                            bgcolor: category.isActive ? '#6366f1' : '#e5e7eb',
                                            width: 40,
                                            height: 40,
                                        }}
                                    >
                                        <FolderIcon />
                                    </Avatar>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography
                                            variant="subtitle1"
                                            sx={{
                                                fontWeight: 600,
                                                fontSize: '14px',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            {category.name}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            <LinkIcon sx={{ fontSize: 12 }} />
                                            /{category.slug}
                                        </Typography>
                                    </Box>
                                </Box>

                                {/* Excerpt */}
                                {category.excerpt && (
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            color: '#6b7280',
                                            mb: 1.5,
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            display: '-webkit-box',
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical',
                                            fontSize: '12px',
                                        }}
                                    >
                                        {category.excerpt}
                                    </Typography>
                                )}

                                {/* Blog Count */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                    <ArticleIcon sx={{ fontSize: 16, color: '#9ca3af' }} />
                                    <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                        {category.blogCount || 0} blog{(category.blogCount || 0) !== 1 ? 's' : ''}
                                    </Typography>
                                </Box>

                                {/* Created Date */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <ScheduleIcon sx={{ fontSize: 16, color: '#9ca3af' }} />
                                    <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                        Created: {new Date(category.createdAt || '').toLocaleDateString()}
                                    </Typography>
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
                                <Tooltip title="View Details">
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setSelectedCategory(category);
                                            setShowDetailsDialog(true);
                                        }}
                                    >
                                        <VisibilityIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title={category.isActive ? 'Deactivate' : 'Activate'}>
                                    <IconButton
                                        size="small"
                                        onClick={() => handleToggleStatus(category)}
                                        color={category.isActive ? 'warning' : 'success'}
                                    >
                                        {category.isActive ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title="Edit">
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setEditingCategory(category);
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
                                        onClick={() => handleDelete(category)}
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
                        <TableCell sx={{ fontWeight: 600 }}>Category</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Slug</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                            <TableSortLabel
                                active={orderBy === 'blogCount'}
                                direction={orderBy === 'blogCount' ? order : 'asc'}
                                onClick={() => {
                                    setOrder(orderBy === 'blogCount' && order === 'asc' ? 'desc' : 'asc');
                                    setOrderBy('blogCount');
                                }}
                            >
                                Blogs
                            </TableSortLabel>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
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
                    {paginatedCategories.map((category) => (
                        <TableRow key={category._id} hover>
                            <TableCell>
                                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                    <Avatar
                                        sx={{
                                            width: 40,
                                            height: 40,
                                            bgcolor: category.isActive ? '#6366f1' : '#e5e7eb',
                                        }}
                                    >
                                        <FolderIcon fontSize="small" />
                                    </Avatar>
                                    <Box>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                fontWeight: 600,
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            {category.name}
                                        </Typography>
                                        {category.excerpt && (
                                            <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                                {category.excerpt.length > 50 ? category.excerpt.substring(0, 50) + '...' : category.excerpt}
                                            </Typography>
                                        )}
                                    </Box>
                                </Box>
                            </TableCell>
                            <TableCell>
                                <Typography variant="caption" sx={{ color: '#6b7280', fontFamily: 'monospace' }}>
                                    /{category.slug}
                                </Typography>
                            </TableCell>
                            <TableCell>
                                <Chip
                                    label={category.blogCount || 0}
                                    size="small"
                                    color={category.blogCount ? 'primary' : 'default'}
                                    variant="outlined"
                                />
                            </TableCell>
                            <TableCell>
                                <Chip
                                    label={category.isActive ? 'Active' : 'Inactive'}
                                    size="small"
                                    color={category.isActive ? 'success' : 'default'}
                                    sx={{ textTransform: 'capitalize' }}
                                />
                            </TableCell>
                            <TableCell>
                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                    {new Date(category.createdAt || '').toLocaleDateString()}
                                </Typography>
                            </TableCell>
                            <TableCell align="right">
                                <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                                    <Tooltip title="View">
                                        <IconButton
                                            size="small"
                                            onClick={() => {
                                                setSelectedCategory(category);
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
                                                setEditingCategory(category);
                                                setOpenEditor(true);
                                            }}
                                        >
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={category.isActive ? 'Deactivate' : 'Activate'}>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleToggleStatus(category)}
                                            color={category.isActive ? 'warning' : 'success'}
                                        >
                                            {category.isActive ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete">
                                        <IconButton
                                            size="small"
                                            onClick={() => handleDelete(category)}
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
                    Blog Category Management
                </Typography>
                <Typography variant="body2" sx={{ color: '#6b7280' }}>
                    Manage and organize your blog categories efficiently
                </Typography>
            </Box>

            {/* Statistics Cards */}
            <StatsCards />

            {/* Filters and Actions */}
            <Paper sx={{ p: 2, mb: 3, borderRadius: '12px' }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} md={4}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Search categories..."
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
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                label="Status"
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="active">Active</MenuItem>
                                <MenuItem value="inactive">Inactive</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Sort By</InputLabel>
                            <Select
                                value={orderBy}
                                onChange={(e) => setOrderBy(e.target.value as OrderBy)}
                                label="Sort By"
                            >
                                <MenuItem value="createdAt">Created</MenuItem>
                                <MenuItem value="updatedAt">Updated</MenuItem>
                                <MenuItem value="name">Name</MenuItem>
                                <MenuItem value="blogCount">Blog Count</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={4} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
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
                                setEditingCategory(null);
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
                            Create Category
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {/* Content */}
            {loading ? (
                <Grid container spacing={3}>
                    {[...Array(8)].map((_, index) => (
                        <Grid item size={{ xs: 6, md: 2 }} key={index}>
                            <Card sx={{ borderRadius: '16px', p: 2 }}>
                                <Skeleton variant="circular" width={40} height={40} />
                                <Skeleton variant="text" sx={{ mt: 2 }} />
                                <Skeleton variant="text" width="60%" />
                                <Skeleton variant="text" width="80%" />
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            ) : filteredCategories.length === 0 ? (
                <Paper sx={{ p: 8, textAlign: 'center', borderRadius: '16px' }}>
                    <CategoryIcon sx={{ fontSize: 64, color: '#d1d5db', mb: 2 }} />
                    <Typography variant="h6" sx={{ color: '#6b7280', mb: 1 }}>
                        No categories found
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#9ca3af', mb: 2 }}>
                        {searchTerm || statusFilter !== 'all'
                            ? 'Try adjusting your filters'
                            : 'Create your first category to get started'}
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => {
                            setEditingCategory(null);
                            setOpenEditor(true);
                        }}
                        sx={{
                            backgroundColor: '#6366f1',
                            '&:hover': { backgroundColor: '#4f46e5' },
                            textTransform: 'none',
                        }}
                    >
                        Create Category
                    </Button>
                </Paper>
            ) : (
                <>
                    <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ color: '#6b7280' }}>
                            Showing {filteredCategories.length} categories
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                            <Chip
                                label={`Active: ${stats.active}`}
                                size="small"
                                color="success"
                                variant="outlined"
                            />
                            <Chip
                                label={`Inactive: ${stats.inactive}`}
                                size="small"
                                color="default"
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

                    {filteredCategories.length > rowsPerPage && (
                        <TablePagination
                            component="div"
                            count={filteredCategories.length}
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

            {/* Category Editor */}
            <BlogCategoryEditor
                open={openEditor}
                onClose={() => setOpenEditor(false)}
                category={editingCategory}
                onSave={loadCategories}
            />

            {/* Category Details Dialog */}
            <Dialog
                open={showDetailsDialog}
                onClose={() => setShowDetailsDialog(false)}
                maxWidth="sm"
                fullWidth
            >
                {selectedCategory && (
                    <>
                        <DialogTitle>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <FolderOpenIcon sx={{ color: '#6366f1' }} />
                                Category Details
                            </Box>
                        </DialogTitle>
                        <DialogContent dividers>
                            <Box sx={{ mb: 2 }}>
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    {selectedCategory.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#9ca3af', fontFamily: 'monospace' }}>
                                    /{selectedCategory.slug}
                                </Typography>
                            </Box>

                            {selectedCategory.excerpt && (
                                <Box sx={{ mb: 2 }}>
                                    <Typography variant="body2" sx={{ color: '#6b7280' }}>
                                        {selectedCategory.excerpt}
                                    </Typography>
                                </Box>
                            )}

                            <Divider sx={{ my: 2 }} />

                            <Grid container spacing={2}>
                                <Grid item xs={6}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Status
                                    </Typography>
                                    <Box>
                                        <Chip
                                            label={selectedCategory.isActive ? 'Active' : 'Inactive'}
                                            size="small"
                                            color={selectedCategory.isActive ? 'success' : 'default'}
                                        />
                                    </Box>
                                </Grid>
                                <Grid item xs={6}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Blog Count
                                    </Typography>
                                    <Box>
                                        <Chip
                                            label={selectedCategory.blogCount || 0}
                                            size="small"
                                            color="primary"
                                            variant="outlined"
                                        />
                                    </Box>
                                </Grid>
                                <Grid item xs={6}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Created At
                                    </Typography>
                                    <Typography variant="body2">
                                        {new Date(selectedCategory.createdAt || '').toLocaleString()}
                                    </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                        Last Updated
                                    </Typography>
                                    <Typography variant="body2">
                                        {new Date(selectedCategory.updatedAt || '').toLocaleString()}
                                    </Typography>
                                </Grid>
                            </Grid>

                            {!selectedCategory.isActive && (
                                <Alert severity="warning" sx={{ mt: 2 }}>
                                    This category is inactive. Activate it to make it visible on the website.
                                </Alert>
                            )}
                        </DialogContent>
                        <DialogActions>
                            {!selectedCategory.isActive && (
                                <Button
                                    startIcon={<RestoreIcon />}
                                    onClick={() => {
                                        handleRestore(selectedCategory);
                                        setShowDetailsDialog(false);
                                    }}
                                    color="primary"
                                >
                                    Restore
                                </Button>
                            )}
                            <Button
                                startIcon={<EditIcon />}
                                onClick={() => {
                                    setEditingCategory(selectedCategory);
                                    setOpenEditor(true);
                                    setShowDetailsDialog(false);
                                }}
                                color="primary"
                            >
                                Edit
                            </Button>
                            <Button
                                startIcon={<DeleteForeverIcon />}
                                onClick={() => {
                                    handlePermanentDelete(selectedCategory);
                                    setShowDetailsDialog(false);
                                }}
                                color="error"
                            >
                                Delete Permanently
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

export default BlogCategoryManagement;
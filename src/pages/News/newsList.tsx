// NewsList.tsx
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
    Autocomplete,
    Badge,
    Avatar,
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
    NewReleases as NewReleasesIcon,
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
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import api from '../../axiosInstance';
import NewsEditor, { NewsArticle } from './NewsEditor';

type ViewMode = 'grid' | 'table';
type Order = 'asc' | 'desc';
type OrderBy = 'title' | 'createdAt' | 'updatedAt' | 'publishedAt' | 'views' | 'likes' | 'readTime';

interface CategoryFilter {
    _id: string;
    name: string;
    hiName?: string;
    color?: string;
}

interface SubCategoryFilter {
    _id: string;
    name: string;
    hiName?: string;
}

const NewsList: React.FC = () => {
    const [news, setNews] = useState<NewsArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [openEditor, setOpenEditor] = useState(false);
    const [editingNews, setEditingNews] = useState<NewsArticle | null>(null);

    // Table/Grid state
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(12);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [subCategoryFilter, setSubCategoryFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [order, setOrder] = useState<Order>('desc');
    const [orderBy, setOrderBy] = useState<OrderBy>('createdAt');

    // Filter options
    const [categories, setCategories] = useState<CategoryFilter[]>([]);
    const [subCategories, setSubCategories] = useState<SubCategoryFilter[]>([]);

    useEffect(() => {
        loadNews();
        loadFilterOptions();
    }, []);

    const loadFilterOptions = async () => {
        try {
            const [catRes, subRes] = await Promise.all([
                api.get('/categories?isActive=true&limit=100'),
                api.get('/categories/sub?limit=200'),
            ]);
            setCategories(catRes.data.data || []);
            setSubCategories(subRes.data.data || []);
        } catch (error) {
            console.error('Failed to load filter options', error);
        }
    };

    const loadNews = async () => {
        try {
            setLoading(true);
            const response = await api.get('/news?limit=200');
            setNews(response.data.data || []);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to load news');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        const result = await Swal.fire({
            title: 'Delete News?',
            text: 'This action cannot be undone.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!',
        });

        if (result.isConfirmed) {
            try {
                await api.delete(`/news/${id}`);
                toast.success('News deleted successfully');
                loadNews();
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Failed to delete news');
            }
        }
    };

    const handleQuickToggle = async (newsItem: NewsArticle, action: string) => {
        try {
            const endpoints: Record<string, string> = {
                breaking: `/news/${newsItem._id}/breaking`,
                featured: `/news/${newsItem._id}/featured`,
                trending: `/news/${newsItem._id}/trending`,
                status: `/news/${newsItem._id}/status`,
            };

            if (action === 'status') {
                const newStatus = newsItem.status === 'published' ? 'draft' : 'published';
                await api.patch(endpoints[action], { status: newStatus });
                toast.success(`Status changed to ${newStatus}`);
            } else {
                await api.patch(endpoints[action]);
                toast.success(`${action} toggled successfully`);
            }
            loadNews();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Action failed');
        }
    };

    // Filtering and sorting
    const getCategoryInfo = (category: any): CategoryFilter | null => {
        if (typeof category === 'object' && category !== null) {
            return category as CategoryFilter;
        }
        return categories.find(c => c._id === category) || null;
    };

    const getSubCategoryInfo = (subCategory: any): SubCategoryFilter | null => {
        if (typeof subCategory === 'object' && subCategory !== null) {
            return subCategory as SubCategoryFilter;
        }
        return subCategories.find(s => s._id === subCategory) || null;
    };

    const getCategoryId = (category: any): string => {
        if (typeof category === 'object' && category !== null) {
            return category._id;
        }
        return category || '';
    };

    const getSubCategoryId = (subCategory: any): string => {
        if (typeof subCategory === 'object' && subCategory !== null) {
            return subCategory._id;
        }
        return subCategory || '';
    };

    const filteredNews = news
        .filter(item => {
            const matchesSearch = searchTerm === '' ||
                item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.hiTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.author?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCategory = categoryFilter === 'all' || getCategoryId(item.category) === categoryFilter;
            const matchesSubCategory = subCategoryFilter === 'all' || getSubCategoryId(item.subCategory) === subCategoryFilter;
            const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
            const matchesType = typeFilter === 'all' || item.type === typeFilter;

            return matchesSearch && matchesCategory && matchesSubCategory && matchesStatus && matchesType;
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
                case 'publishedAt':
                    return multiplier * (new Date(a.publishedAt || '').getTime() - new Date(b.publishedAt || '').getTime());
                case 'views':
                    return multiplier * ((a.views || 0) - (b.views || 0));
                case 'likes':
                    return multiplier * ((a.likes || 0) - (b.likes || 0));
                case 'readTime':
                    return multiplier * ((a.readTime || 0) - (b.readTime || 0));
                default:
                    return 0;
            }
        });

    const paginatedNews = filteredNews.slice(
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

    // Grid View
    const GridView = () => (
        <Grid container spacing={3}>
            {paginatedNews.map((item, index) => {
                const catInfo = getCategoryInfo(item.category);
                const subInfo = getSubCategoryInfo(item.subCategory);

                return (
                    <Grid size={{ xs: 12, md: 4, lg: 3 }} key={item._id}>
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
                                        label={item.status}
                                        size="small"
                                        color={getStatusColor(item.status || 'draft')}
                                        sx={{ fontWeight: 600, textTransform: 'capitalize' }}
                                    />
                                </Box>

                                {/* Category Bar */}
                                {catInfo && (
                                    <Box
                                        sx={{
                                            px: 2,
                                            py: 1,
                                            backgroundColor: catInfo.color ? `${catInfo.color}15` : '#f3f4f6',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                width: 8,
                                                height: 8,
                                                borderRadius: '50%',
                                                backgroundColor: catInfo.color || '#6366f1',
                                            }}
                                        />
                                        <Typography variant="caption" sx={{ fontWeight: 500 }}>
                                            {catInfo.name}
                                        </Typography>
                                        {subInfo && (
                                            <>
                                                <Typography variant="caption" sx={{ color: '#9ca3af' }}>→</Typography>
                                                <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                                    {subInfo.name}
                                                </Typography>
                                            </>
                                        )}
                                    </Box>
                                )}

                                {/* Featured Image */}
                                {item.featuredImage && (
                                    <CardMedia
                                        component="img"
                                        height="140"
                                        image={item.featuredImage}
                                        alt={item.title}
                                        sx={{ objectFit: 'cover' }}
                                    />
                                )}

                                <CardContent sx={{ flex: 1, pb: 1 }}>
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
                                        {item.title}
                                    </Typography>

                                    {/* Badges Row */}
                                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                                        {item.isBreaking && (
                                            <Chip
                                                icon={<NewReleasesIcon />}
                                                label="Breaking"
                                                size="small"
                                                color="error"
                                                variant="outlined"
                                            />
                                        )}
                                        {item.isFeatured && (
                                            <Chip
                                                icon={<StarIcon />}
                                                label="Featured"
                                                size="small"
                                                color="warning"
                                                variant="outlined"
                                            />
                                        )}
                                        {item.isTrending && (
                                            <Chip
                                                icon={<TrendingUpIcon />}
                                                label="Trending"
                                                size="small"
                                                color="info"
                                                variant="outlined"
                                            />
                                        )}
                                    </Box>

                                    {/* Stats */}
                                    <Box sx={{ display: 'flex', gap: 2, color: '#9ca3af', fontSize: '12px' }}>
                                        {item.views !== undefined && (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <RemoveRedEyeIcon sx={{ fontSize: 14 }} />
                                                {item.views}
                                            </Box>
                                        )}
                                        {item.likes !== undefined && (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <ThumbUpIcon sx={{ fontSize: 14 }} />
                                                {item.likes}
                                            </Box>
                                        )}
                                        {item.readTime !== undefined && item.readTime > 0 && (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <TimerIcon sx={{ fontSize: 14 }} />
                                                {item.readTime}m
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
                                    <Tooltip title={item.isBreaking ? 'Remove Breaking' : 'Mark Breaking'}>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleQuickToggle(item, 'breaking')}
                                            color={item.isBreaking ? 'error' : 'default'}
                                        >
                                            <NewReleasesIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={item.isFeatured ? 'Remove Featured' : 'Mark Featured'}>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleQuickToggle(item, 'featured')}
                                            color={item.isFeatured ? 'warning' : 'default'}
                                        >
                                            {item.isFeatured ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={item.isTrending ? 'Remove Trending' : 'Mark Trending'}>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleQuickToggle(item, 'trending')}
                                            color={item.isTrending ? 'info' : 'default'}
                                        >
                                            <TrendingUpIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={item.status === 'published' ? 'Unpublish' : 'Publish'}>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleQuickToggle(item, 'status')}
                                            color={item.status === 'published' ? 'success' : 'default'}
                                        >
                                            {item.status === 'published' ? <UnpublishedIcon fontSize="small" /> : <PublishIcon fontSize="small" />}
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Edit">
                                        <IconButton
                                            size="small"
                                            onClick={() => {
                                                setEditingNews(item);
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
                                            onClick={() => handleDelete(item._id!)}
                                            sx={{ color: '#ef4444' }}
                                        >
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </Card>
                        </motion.div>
                    </Grid>
                );
            })}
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
                        <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Flags</TableCell>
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
                                active={orderBy === 'publishedAt'}
                                direction={orderBy === 'publishedAt' ? order : 'asc'}
                                onClick={() => {
                                    setOrder(orderBy === 'publishedAt' && order === 'asc' ? 'desc' : 'asc');
                                    setOrderBy('publishedAt');
                                }}
                            >
                                Published
                            </TableSortLabel>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>Actions</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {paginatedNews.map((item) => {
                        const catInfo = getCategoryInfo(item.category);
                        const subInfo = getSubCategoryInfo(item.subCategory);

                        return (
                            <TableRow key={item._id} hover>
                                <TableCell>
                                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                        {item.featuredImage ? (
                                            <Avatar
                                                variant="rounded"
                                                src={item.featuredImage}
                                                sx={{ width: 48, height: 48 }}
                                            />
                                        ) : (
                                            <Avatar
                                                variant="rounded"
                                                sx={{ width: 48, height: 48, backgroundColor: '#e5e7eb' }}
                                            >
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
                                                {item.title}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                                {item.slug}
                                            </Typography>
                                        </Box>
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    {catInfo ? (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            {catInfo.color && (
                                                <Box
                                                    sx={{
                                                        width: 8,
                                                        height: 8,
                                                        borderRadius: '50%',
                                                        backgroundColor: catInfo.color,
                                                    }}
                                                />
                                            )}
                                            <Typography variant="body2">{catInfo.name}</Typography>
                                            {subInfo && (
                                                <Typography variant="caption" sx={{ color: '#9ca3af' }}>
                                                    → {subInfo.name}
                                                </Typography>
                                            )}
                                        </Box>
                                    ) : (
                                        <Chip label="No Category" size="small" />
                                    )}
                                </TableCell>
                                <TableCell>
                                    <Chip label={item.type} size="small" variant="outlined" />
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={item.status}
                                        size="small"
                                        color={getStatusColor(item.status || 'draft')}
                                        sx={{ textTransform: 'capitalize' }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', gap: 0.3 }}>
                                        {item.isBreaking && <Chip label="B" size="small" color="error" />}
                                        {item.isFeatured && <Chip label="F" size="small" color="warning" />}
                                        {item.isTrending && <Chip label="T" size="small" color="info" />}
                                        {!item.isBreaking && !item.isFeatured && !item.isTrending && (
                                            <Typography variant="caption" sx={{ color: '#d1d5db' }}>-</Typography>
                                        )}
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', gap: 1.5, fontSize: '12px', color: '#6b7280' }}>
                                        <Tooltip title="Views">
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                                                <RemoveRedEyeIcon sx={{ fontSize: 14 }} />
                                                {item.views || 0}
                                            </Box>
                                        </Tooltip>
                                        <Tooltip title="Likes">
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                                                <ThumbUpIcon sx={{ fontSize: 14 }} />
                                                {item.likes || 0}
                                            </Box>
                                        </Tooltip>
                                        {item.readTime > 0 && (
                                            <Tooltip title="Read time">
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                                                    <TimerIcon sx={{ fontSize: 14 }} />
                                                    {item.readTime}m
                                                </Box>
                                            </Tooltip>
                                        )}
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    <Typography variant="caption" sx={{ color: '#6b7280' }}>
                                        {item.publishedAt
                                            ? new Date(item.publishedAt).toLocaleDateString()
                                            : item.scheduledAt
                                                ? `Scheduled: ${new Date(item.scheduledAt).toLocaleDateString()}`
                                                : 'Not published'}
                                    </Typography>
                                </TableCell>
                                <TableCell align="right">
                                    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                                        <Tooltip title="Edit">
                                            <IconButton
                                                size="small"
                                                onClick={() => {
                                                    setEditingNews(item);
                                                    setOpenEditor(true);
                                                }}
                                            >
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Delete">
                                            <IconButton
                                                size="small"
                                                onClick={() => handleDelete(item._id!)}
                                                sx={{ color: '#ef4444' }}
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </TableContainer>
    );

    return (
        <div>
            {/* Filters and Actions */}
            <Paper sx={{ p: 2, mb: 3, borderRadius: '12px' }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} md={3}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Search news..."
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
                    <Grid item xs={6} md={1.5}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Category</InputLabel>
                            <Select
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                label="Category"
                            >
                                <MenuItem value="all">All</MenuItem>
                                {categories.map((cat) => (
                                    <MenuItem key={cat._id} value={cat._id}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            {cat.color && (
                                                <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: cat.color }} />
                                            )}
                                            {cat.name}
                                        </Box>
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={1.5}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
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
                    <Grid item xs={6} md={1.5}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Type</InputLabel>
                            <Select
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                label="Type"
                            >
                                <MenuItem value="all">All</MenuItem>
                                <MenuItem value="news">News</MenuItem>
                                <MenuItem value="article">Article</MenuItem>
                                <MenuItem value="blog">Blog</MenuItem>
                                <MenuItem value="press-release">Press Release</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={6} md={1.5}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Sort By</InputLabel>
                            <Select
                                value={orderBy}
                                onChange={(e) => setOrderBy(e.target.value as OrderBy)}
                                label="Sort By"
                            >
                                <MenuItem value="createdAt">Created</MenuItem>
                                <MenuItem value="updatedAt">Updated</MenuItem>
                                <MenuItem value="publishedAt">Published</MenuItem>
                                <MenuItem value="title">Title</MenuItem>
                                <MenuItem value="views">Views</MenuItem>
                                <MenuItem value="likes">Likes</MenuItem>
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
                                setEditingNews(null);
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
                            Create News
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {/* Content */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
                    <CircularProgress />
                </Box>
            ) : filteredNews.length === 0 ? (
                <Paper sx={{ p: 8, textAlign: 'center', borderRadius: '16px' }}>
                    <CategoryIcon sx={{ fontSize: 64, color: '#d1d5db', mb: 2 }} />
                    <Typography variant="h6" sx={{ color: '#6b7280', mb: 1 }}>
                        No news articles found
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#9ca3af', mb: 2 }}>
                        {searchTerm || categoryFilter !== 'all' || statusFilter !== 'all'
                            ? 'Try adjusting your filters'
                            : 'Create your first news article to get started'}
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => {
                            setEditingNews(null);
                            setOpenEditor(true);
                        }}
                        sx={{
                            backgroundColor: '#6366f1',
                            '&:hover': { backgroundColor: '#4f46e5' },
                            textTransform: 'none',
                        }}
                    >
                        Create News Article
                    </Button>
                </Paper>
            ) : (
                <>
                    <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ color: '#6b7280' }}>
                            Showing {filteredNews.length} articles
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                            <Chip
                                label={`Published: ${news.filter(n => n.status === 'published').length}`}
                                size="small"
                                color="success"
                                variant="outlined"
                            />
                            <Chip
                                label={`Draft: ${news.filter(n => n.status === 'draft').length}`}
                                size="small"
                                color="warning"
                                variant="outlined"
                            />
                            <Chip
                                label={`Breaking: ${news.filter(n => n.isBreaking).length}`}
                                size="small"
                                color="error"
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

                    {filteredNews.length > rowsPerPage && (
                        <TablePagination
                            component="div"
                            count={filteredNews.length}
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

            {/* Full Screen News Editor */}
            <NewsEditor
                open={openEditor}
                onClose={() => setOpenEditor(false)}
                news={editingNews}
                onSave={loadNews}
            />
        </div>
    );
};

export default NewsList;
/**
 * 数据处理模块
 * 用于读取和分析消费数据
 */

// 消费数据（从CSV转换而来）
const transactionData = [
    { date: '2025-01-01 08:30:00', category: '餐饮', amount: 15.50, description: '早餐-豆浆油条' },
    { date: '2025-01-01 12:15:00', category: '餐饮', amount: 35.00, description: '午餐-快餐' },
    { date: '2025-01-01 14:30:00', category: '购物', amount: 128.00, description: '超市购物' },
    { date: '2025-01-01 19:45:00', category: '餐饮', amount: 88.00, description: '晚餐-火锅' },
    { date: '2025-01-01 21:00:00', category: '娱乐', amount: 45.00, description: '电影票' },
    { date: '2025-01-02 07:45:00', category: '交通', amount: 5.00, description: '地铁' },
    { date: '2025-01-02 12:30:00', category: '餐饮', amount: 42.00, description: '午餐-中餐' },
    { date: '2025-01-02 15:00:00', category: '购物', amount: 256.00, description: '服装' },
    { date: '2025-01-02 18:30:00', category: '餐饮', amount: 65.00, description: '晚餐-日料' },
    { date: '2025-01-02 20:15:00', category: '娱乐', amount: 30.00, description: '咖啡厅' },
    { date: '2025-01-03 08:00:00', category: '餐饮', amount: 18.00, description: '早餐-包子' },
    { date: '2025-01-03 12:00:00', category: '餐饮', amount: 38.00, description: '午餐-盖饭' },
    { date: '2025-01-03 16:30:00', category: '购物', amount: 89.00, description: '书店' },
    { date: '2025-01-03 19:00:00', category: '餐饮', amount: 120.00, description: '晚餐-西餐' },
    { date: '2025-01-03 22:30:00', category: '娱乐', amount: 68.00, description: 'KTV' },
    { date: '2025-01-04 09:00:00', category: '交通', amount: 50.00, description: '打车' },
    { date: '2025-01-04 12:20:00', category: '餐饮', amount: 45.00, description: '午餐-面馆' },
    { date: '2025-01-04 14:00:00', category: '购物', amount: 380.00, description: '电子产品' },
    { date: '2025-01-04 18:45:00', category: '餐饮', amount: 95.00, description: '晚餐-烧烤' },
    { date: '2025-01-04 21:30:00', category: '娱乐', amount: 55.00, description: '酒吧' },
    { date: '2025-01-05 08:15:00', category: '餐饮', amount: 12.00, description: '早餐-煎饼' },
    { date: '2025-01-05 11:45:00', category: '餐饮', amount: 52.00, description: '午餐-自助餐' },
    { date: '2025-01-05 15:30:00', category: '购物', amount: 168.00, description: '化妆品' },
    { date: '2025-01-05 19:15:00', category: '餐饮', amount: 78.00, description: '晚餐-川菜' },
    { date: '2025-01-05 20:45:00', category: '娱乐', amount: 40.00, description: '游戏厅' },
    { date: '2025-01-06 07:30:00', category: '交通', amount: 8.00, description: '公交' },
    { date: '2025-01-06 12:10:00', category: '餐饮', amount: 48.00, description: '午餐-快餐' },
    { date: '2025-01-06 16:00:00', category: '购物', amount: 520.00, description: '家电' },
    { date: '2025-01-06 19:30:00', category: '餐饮', amount: 135.00, description: '晚餐-海鲜' },
    { date: '2025-01-06 22:00:00', category: '娱乐', amount: 88.00, description: '夜宵' },
    { date: '2025-01-07 08:45:00', category: '餐饮', amount: 20.00, description: '早餐-粥' },
    { date: '2025-01-07 12:30:00', category: '餐饮', amount: 55.00, description: '午餐-韩餐' },
    { date: '2025-01-07 14:30:00', category: '购物', amount: 95.00, description: '文具' },
    { date: '2025-01-07 18:00:00', category: '餐饮', amount: 68.00, description: '晚餐-粤菜' },
    { date: '2025-01-07 21:15:00', category: '娱乐', amount: 75.00, description: '台球' },
    { date: '2025-01-08 09:15:00', category: '交通', amount: 15.00, description: '地铁' },
    { date: '2025-01-08 12:00:00', category: '餐饮', amount: 42.00, description: '午餐-盒饭' },
    { date: '2025-01-08 15:45:00', category: '购物', amount: 288.00, description: '运动用品' },
    { date: '2025-01-08 19:45:00', category: '餐饮', amount: 158.00, description: '晚餐-自助烤肉' },
    { date: '2025-01-08 23:00:00', category: '娱乐', amount: 120.00, description: '酒吧' },
    { date: '2025-01-09 08:00:00', category: '餐饮', amount: 16.00, description: '早餐-馒头' },
    { date: '2025-01-09 11:30:00', category: '餐饮', amount: 38.00, description: '午餐-沙拉' },
    { date: '2025-01-09 14:00:00', category: '购物', amount: 450.00, description: '鞋子' },
    { date: '2025-01-09 18:30:00', category: '餐饮', amount: 92.00, description: '晚餐-湘菜' },
    { date: '2025-01-09 20:30:00', category: '娱乐', amount: 65.00, description: '密室逃脱' },
    { date: '2025-01-10 07:45:00', category: '交通', amount: 12.00, description: '打车' },
    { date: '2025-01-10 12:15:00', category: '餐饮', amount: 48.00, description: '午餐-拉面' },
    { date: '2025-01-10 16:30:00', category: '购物', amount: 680.00, description: '数码配件' },
    { date: '2025-01-10 19:00:00', category: '餐饮', amount: 188.00, description: '晚餐-日式料理' },
    { date: '2025-01-10 22:00:00', category: '娱乐', amount: 95.00, description: '夜店' },
    { date: '2025-01-11 08:30:00', category: '餐饮', amount: 22.00, description: '早餐-三明治' },
    { date: '2025-01-11 12:00:00', category: '餐饮', amount: 58.00, description: '午餐-意面' },
    { date: '2025-01-11 15:00:00', category: '购物', amount: 320.00, description: '箱包' },
    { date: '2025-01-11 18:45:00', category: '餐饮', amount: 108.00, description: '晚餐-火锅' },
    { date: '2025-01-11 21:00:00', category: '娱乐', amount: 48.00, description: '电影' },
    { date: '2025-01-12 09:00:00', category: '交通', amount: 6.00, description: '地铁' },
    { date: '2025-01-12 12:30:00', category: '餐饮', amount: 45.00, description: '午餐-快餐' },
    { date: '2025-01-12 14:45:00', category: '购物', amount: 156.00, description: '零食' },
    { date: '2025-01-12 19:30:00', category: '餐饮', amount: 75.00, description: '晚餐-东北菜' },
    { date: '2025-01-12 22:30:00', category: '娱乐', amount: 85.00, description: '酒吧' },
    { date: '2025-01-13 08:15:00', category: '餐饮', amount: 18.00, description: '早餐-豆腐脑' },
    { date: '2025-01-13 11:45:00', category: '餐饮', amount: 52.00, description: '午餐-便当' },
    { date: '2025-01-13 16:00:00', category: '购物', amount: 890.00, description: '手机配件' },
    { date: '2025-01-13 19:15:00', category: '餐饮', amount: 128.00, description: '晚餐-西餐' },
    { date: '2025-01-13 21:45:00', category: '娱乐', amount: 68.00, description: '桌游' },
    { date: '2025-01-14 07:30:00', category: '交通', amount: 25.00, description: '打车' },
    { date: '2025-01-14 12:10:00', category: '餐饮', amount: 48.00, description: '午餐-盖饭' },
    { date: '2025-01-14 15:30:00', category: '购物', amount: 420.00, description: '护肤品' },
    { date: '2025-01-14 18:00:00', category: '餐饮', amount: 98.00, description: '晚餐-烤鱼' },
    { date: '2025-01-14 20:00:00', category: '娱乐', amount: 55.00, description: '咖啡' },
    { date: '2025-01-15 08:45:00', category: '餐饮', amount: 15.00, description: '早餐-粥' },
    { date: '2025-01-15 12:30:00', category: '餐饮', amount: 62.00, description: '午餐-自助' },
    { date: '2025-01-15 14:00:00', category: '购物', amount: 580.00, description: '家居用品' },
    { date: '2025-01-15 19:45:00', category: '餐饮', amount: 145.00, description: '晚餐-海鲜自助' },
    { date: '2025-01-15 23:00:00', category: '娱乐', amount: 120.00, description: '夜宵烧烤' }
];

/**
 * 数据分析类
 */
class DataAnalyzer {
    constructor(data) {
        this.data = data;
    }

    /**
     * 获取指定日期范围的数据
     */
    getDataByDateRange(startDate, endDate) {
        return this.data.filter(item => {
            const itemDate = new Date(item.date);
            return itemDate >= new Date(startDate) && itemDate <= new Date(endDate);
        });
    }

    /**
     * 按分类统计
     */
    getCategoryStats(data = this.data) {
        const stats = {};
        data.forEach(item => {
            if (!stats[item.category]) {
                stats[item.category] = {
                    total: 0,
                    count: 0,
                    items: []
                };
            }
            stats[item.category].total += item.amount;
            stats[item.category].count++;
            stats[item.category].items.push(item);
        });
        return stats;
    }

    /**
     * 获取总消费
     */
    getTotalAmount(data = this.data) {
        return data.reduce((sum, item) => sum + item.amount, 0);
    }

    /**
     * 获取最大支出
     */
    getMaxTransaction(data = this.data) {
        return data.reduce((max, item) => item.amount > max.amount ? item : max, data[0]);
    }

    /**
     * 获取分类TOP3
     */
    getTopCategories(data = this.data, limit = 3) {
        const stats = this.getCategoryStats(data);
        return Object.entries(stats)
            .map(([category, data]) => ({
                category,
                total: data.total,
                count: data.count,
                percent: 0
            }))
            .sort((a, b) => b.total - a.total)
            .slice(0, limit)
            .map(item => {
                const totalAmount = this.getTotalAmount(data);
                item.percent = Math.round((item.total / totalAmount) * 100);
                return item;
            });
    }

    /**
     * 获取本月数据
     */
    getCurrentMonthData() {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        return this.getDataByDateRange(startOfMonth, endOfMonth);
    }

    /**
     * 获取本周数据
     */
    getCurrentWeekData() {
        // 使用数据中的日期范围（2025-01-09 到 2025-01-15）
        return this.getDataByDateRange('2025-01-09', '2025-01-15 23:59:59');
    }

    /**
     * 生成账单报告
     */
    generateBillReport(type = 'month') {
        let data;
        let title;
        
        if (type === 'month') {
            // 使用全部数据作为本月数据
            data = this.data;
            title = '2025年1月账单';
        } else if (type === 'week') {
            data = this.getCurrentWeekData();
            title = '本周账单 (1/9-1/15)';
        } else {
            data = this.data;
            title = '账单详情';
        }

        const total = this.getTotalAmount(data);
        const categoryStats = this.getCategoryStats(data);
        const topCategories = this.getTopCategories(data);

        return {
            title,
            total,
            categoryStats,
            topCategories,
            transactions: data.slice(0, 10) // 最近10笔
        };
    }

    /**
     * 生成消费报告
     */
    generateConsumptionReport() {
        const weekData = this.getCurrentWeekData();
        const total = this.getTotalAmount(weekData);
        const topCategories = this.getTopCategories(weekData, 3);
        
        // 计算储蓄率（假设月收入8000）
        const monthlyIncome = 8000;
        const savingsRate = Math.round(((monthlyIncome - total) / monthlyIncome) * 100);
        
        // 预算执行率（假设预算1000/周）
        const weeklyBudget = 1000;
        const budgetRate = Math.round((total / weeklyBudget) * 100);

        return {
            period: '2025.01.09 - 2025.01.15',
            total,
            topCategories,
            savingsRate,
            budgetRate,
            transactionCount: weekData.length
        };
    }
}

// 创建全局分析器实例
const dataAnalyzer = new DataAnalyzer(transactionData);

// 导出（用于其他脚本）
if (typeof window !== 'undefined') {
    window.dataAnalyzer = dataAnalyzer;
    window.transactionData = transactionData;
}

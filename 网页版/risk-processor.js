/**
 * 风险评估数据处理模块
 * 基于CSV数据集进行风险等级评估
 */

// 风险等级数据集路径
const riskDatasets = {
    'R1': 'data/risk_R1.csv',
    'R2': 'data/risk_R2.csv',
    'R3': 'data/risk_R3.csv',
    'R4': 'data/risk_R4.csv',
    'R5': 'data/risk_R5.csv'
};

// 风险等级信息
const riskLevels = {
    'R1': {
        code: 'R1',
        name: 'R1-谨慎型',
        color: '#2E7D32',
        desc: '追求稳健，注重本金安全'
    },
    'R2': {
        code: 'R2',
        name: 'R2-稳健型',
        color: '#1565C0',
        desc: '稳健为主，适度追求收益'
    },
    'R3': {
        code: 'R3',
        name: 'R3-平衡型',
        color: '#E65100',
        desc: '平衡风险与收益'
    },
    'R4': {
        code: 'R4',
        name: 'R4-进取型',
        color: '#C2185B',
        desc: '积极进取，追求较高收益'
    },
    'R5': {
        code: 'R5',
        name: 'R5-激进型',
        color: '#C62828',
        desc: '高风险高收益，承受力强'
    }
};

/**
 * 解析CSV数据
 */
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',');
    const data = {};
    
    if (lines.length > 1) {
        const values = lines[1].split(',');
        headers.forEach((header, index) => {
            data[header.trim()] = values[index].trim();
        });
    }
    
    return data;
}

/**
 * 加载风险评估数据
 */
async function loadRiskData(riskLevel) {
    try {
        const response = await fetch(riskDatasets[riskLevel]);
        if (!response.ok) {
            throw new Error(`Failed to load ${riskLevel} data`);
        }
        const csvText = await response.text();
        return parseCSV(csvText);
    } catch (error) {
        console.error(`Error loading risk data for ${riskLevel}:`, error);
        return null;
    }
}

/**
 * 随机选择一个风险等级
 */
function getRandomRiskLevel() {
    const levels = ['R1', 'R2', 'R3', 'R4', 'R5'];
    const randomIndex = Math.floor(Math.random() * levels.length);
    return levels[randomIndex];
}

/**
 * 生成风险评估报告
 */
async function generateRiskAssessment() {
    // 随机选择一个风险等级
    const selectedLevel = getRandomRiskLevel();
    console.log('Selected risk level:', selectedLevel);
    
    // 加载对应的数据
    const userData = await loadRiskData(selectedLevel);
    
    if (!userData) {
        console.error('Failed to load user data');
        return null;
    }
    
    // 获取风险等级信息
    const riskInfo = riskLevels[selectedLevel];
    
    // 解析数据
    const assessment = {
        riskLevel: riskInfo,
        userData: {
            incomeVolatility: parseFloat(userData.income_volatility),
            surplusRate: parseFloat(userData.surplus_rate),
            emergencyCoverage: parseFloat(userData.emergency_coverage),
            dti: parseFloat(userData.dti),
            repaymentPressure: parseFloat(userData.repayment_pressure),
            r1r2Ratio: parseFloat(userData.r1_r2_holding_ratio),
            r4r5Ratio: parseFloat(userData.r4_r5_holding_ratio),
            tradingFrequency: parseInt(userData.trading_frequency),
            leverageUsage: parseInt(userData.leverage_usage),
            concentration: parseFloat(userData.single_product_concentration),
            rigidExpenseRatio: parseFloat(userData.rigid_expense_ratio)
        }
    };
    
    // 生成财务状况分析
    assessment.financialAnalysis = generateFinancialAnalysis(assessment.userData);
    
    // 生成投资偏好分析
    assessment.investmentAnalysis = generateInvestmentAnalysis(assessment.userData);
    
    // 生成优化建议
    assessment.recommendations = generateRecommendations(assessment.userData, selectedLevel);
    
    return assessment;
}

/**
 * 生成财务状况分析
 */
function generateFinancialAnalysis(userData) {
    const analysis = [];
    
    // 收入波动系数
    const volatilityStatus = userData.incomeVolatility < 0.2 ? '稳定' : 
                            userData.incomeVolatility < 0.5 ? '一般' : '波动较大';
    analysis.push({
        label: '收入波动系数',
        value: userData.incomeVolatility.toFixed(2),
        status: volatilityStatus,
        color: userData.incomeVolatility < 0.2 ? '#27AE60' : 
               userData.incomeVolatility < 0.5 ? '#F39C12' : '#E74C3C'
    });
    
    // 月均结余率
    const surplusStatus = userData.surplusRate > 0.3 ? '良好' : 
                         userData.surplusRate > 0.15 ? '一般' : '偏低';
    analysis.push({
        label: '月均结余率',
        value: (userData.surplusRate * 100).toFixed(0) + '%',
        status: surplusStatus,
        color: userData.surplusRate > 0.3 ? '#27AE60' : 
               userData.surplusRate > 0.15 ? '#F39C12' : '#E74C3C'
    });
    
    // 应急资金覆盖
    const emergencyStatus = userData.emergencyCoverage >= 6 ? '充足' : 
                           userData.emergencyCoverage >= 3 ? '良好' : '不足';
    analysis.push({
        label: '应急资金覆盖',
        value: userData.emergencyCoverage.toFixed(1) + '个月',
        status: emergencyStatus,
        color: userData.emergencyCoverage >= 6 ? '#27AE60' : 
               userData.emergencyCoverage >= 3 ? '#F39C12' : '#E74C3C'
    });
    
    // 负债收入比
    const dtiStatus = userData.dti < 0.3 ? '优秀' : 
                     userData.dti < 0.5 ? '良好' : '偏高';
    analysis.push({
        label: '负债收入比',
        value: (userData.dti * 100).toFixed(0) + '%',
        status: dtiStatus,
        color: userData.dti < 0.3 ? '#27AE60' : 
               userData.dti < 0.5 ? '#F39C12' : '#E74C3C'
    });
    
    return analysis;
}

/**
 * 生成投资偏好分析
 */
function generateInvestmentAnalysis(userData) {
    return {
        lowRiskRatio: (userData.r1r2Ratio * 100).toFixed(0),
        highRiskRatio: (userData.r4r5Ratio * 100).toFixed(0),
        tradingFrequency: userData.tradingFrequency,
        leverageUsage: userData.leverageUsage === 1 ? '是' : '否',
        concentration: (userData.concentration * 100).toFixed(0)
    };
}

/**
 * 生成优化建议
 */
function generateRecommendations(userData, riskLevel) {
    const recommendations = [];
    
    // 应急资金建议
    if (userData.emergencyCoverage < 3) {
        recommendations.push(
            `应急资金不足：当前仅覆盖 ${userData.emergencyCoverage.toFixed(1)} 个月支出，建议优先储备至少3个月的应急资金`
        );
    }
    
    // 负债压力建议
    if (userData.dti > 0.5) {
        recommendations.push(
            `负债压力较高：负债收入比为 ${(userData.dti * 100).toFixed(0)}%，建议控制负债，优先偿还高利率债务`
        );
    }
    
    // 投资集中度建议
    if (userData.concentration > 0.5) {
        recommendations.push(
            `投资过于集中：单一产品占比 ${(userData.concentration * 100).toFixed(0)}%，建议分散投资降低风险`
        );
    }
    
    // 风险等级匹配建议
    if ((riskLevel === 'R1' || riskLevel === 'R2') && userData.r4r5Ratio > 0.2) {
        recommendations.push(
            '风险承受能力较低，但持有较多高风险产品，建议调整投资组合，增加稳健型产品'
        );
    }
    
    if (riskLevel === 'R3') {
        recommendations.push(
            '可适当增加中等风险投资产品，建议配置10-15%的指数基金'
        );
    }
    
    if ((riskLevel === 'R4' || riskLevel === 'R5') && userData.emergencyCoverage < 2) {
        recommendations.push(
            '高风险投资者应保持充足的应急资金，建议至少储备3-6个月的生活费用'
        );
    }
    
    if (recommendations.length === 0) {
        recommendations.push('您的财务状况良好，请继续保持！');
    }
    
    return recommendations;
}

// 导出到全局
if (typeof window !== 'undefined') {
    window.riskProcessor = {
        generateRiskAssessment,
        riskLevels
    };
}

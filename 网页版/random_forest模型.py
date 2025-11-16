import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, GridSearchCV, cross_val_score
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
from sklearn.preprocessing import StandardScaler
import matplotlib.pyplot as plt
import seaborn as sns
import warnings
warnings.filterwarnings('ignore')

# 设置中文显示
plt.rcParams['font.sans-serif'] = ['SimHei', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False


class RiskAssessmentModel:
    """用户风险等级评估模型"""
    
    def __init__(self):
        self.model = None
        self.scaler = StandardScaler()
        self.feature_names = None
        self.risk_levels = {
            1: 'R1-谨慎型',
            2: 'R2-稳健型',
            3: 'R3-平衡型',
            4: 'R4-进取型',
            5: 'R5-激进型'
        }
    
    def generate_simulation_data(self, n_samples=5000, output_file='risk_assessment_data.csv'):
        """
        生成模拟数据集
        
        参数:
            n_samples: 样本数量
            output_file: 输出文件名
        """
        np.random.seed(42)
        
        data = []
        
        for _ in range(n_samples):
            # 随机生成风险等级 (1-5)
            risk_level = np.random.choice([1, 2, 3, 4, 5], p=[0.15, 0.30, 0.30, 0.15, 0.10])
            
            # 根据风险等级生成相应特征
            if risk_level == 1:  # R1-谨慎型
                income_volatility = np.random.uniform(0.05, 0.15)
                surplus_rate = np.random.uniform(0.35, 0.50)
                emergency_coverage = np.random.uniform(5.5, 8.0)
                dti = np.random.uniform(0.10, 0.30)
                repayment_pressure = np.random.uniform(0.05, 0.20)
                r1_r2_ratio = np.random.uniform(0.95, 1.00)
                r4_r5_ratio = 0.0
                trading_frequency = np.random.randint(0, 4)
                leverage_usage = 0
                concentration = np.random.uniform(0.15, 0.30)
                rigid_expense_ratio = np.random.uniform(0.45, 0.65)
                
            elif risk_level == 2:  # R2-稳健型
                income_volatility = np.random.uniform(0.15, 0.30)
                surplus_rate = np.random.uniform(0.25, 0.40)
                emergency_coverage = np.random.uniform(3.0, 6.0)
                dti = np.random.uniform(0.25, 0.40)
                repayment_pressure = np.random.uniform(0.15, 0.30)
                r1_r2_ratio = np.random.uniform(0.75, 0.95)
                r4_r5_ratio = np.random.uniform(0.0, 0.10)
                trading_frequency = np.random.randint(3, 13)
                leverage_usage = 0
                concentration = np.random.uniform(0.25, 0.45)
                rigid_expense_ratio = np.random.uniform(0.35, 0.55)
                
            elif risk_level == 3:  # R3-平衡型
                income_volatility = np.random.uniform(0.30, 0.50)
                surplus_rate = np.random.uniform(0.15, 0.30)
                emergency_coverage = np.random.uniform(1.8, 3.5)
                dti = np.random.uniform(0.35, 0.50)
                repayment_pressure = np.random.uniform(0.25, 0.40)
                r1_r2_ratio = np.random.uniform(0.50, 0.75)
                r4_r5_ratio = np.random.uniform(0.10, 0.30)
                trading_frequency = np.random.randint(12, 25)
                leverage_usage = np.random.choice([0, 1], p=[0.9, 0.1])
                concentration = np.random.uniform(0.30, 0.50)
                rigid_expense_ratio = np.random.uniform(0.25, 0.45)
                
            elif risk_level == 4:  # R4-进取型
                income_volatility = np.random.uniform(0.45, 0.80)
                surplus_rate = np.random.uniform(0.08, 0.20)
                emergency_coverage = np.random.uniform(0.8, 2.0)
                dti = np.random.uniform(0.45, 0.60)
                repayment_pressure = np.random.uniform(0.35, 0.50)
                r1_r2_ratio = np.random.uniform(0.20, 0.50)
                r4_r5_ratio = np.random.uniform(0.40, 0.70)
                trading_frequency = np.random.randint(24, 49)
                leverage_usage = np.random.choice([0, 1], p=[0.7, 0.3])
                concentration = np.random.uniform(0.40, 0.65)
                rigid_expense_ratio = np.random.uniform(0.20, 0.40)
                
            else:  # R5-激进型
                income_volatility = np.random.uniform(0.70, 1.50)
                surplus_rate = np.random.uniform(0.03, 0.12)
                emergency_coverage = np.random.uniform(0.3, 1.2)
                dti = np.random.uniform(0.50, 0.70)
                repayment_pressure = np.random.uniform(0.40, 0.60)
                r1_r2_ratio = np.random.uniform(0.0, 0.30)
                r4_r5_ratio = np.random.uniform(0.60, 1.00)
                trading_frequency = np.random.randint(48, 100)
                leverage_usage = np.random.choice([0, 1], p=[0.3, 0.7])
                concentration = np.random.uniform(0.55, 0.85)
                rigid_expense_ratio = np.random.uniform(0.15, 0.35)
            
            # 添加一些噪声使数据更真实
            income_volatility += np.random.normal(0, 0.02)
            emergency_coverage += np.random.normal(0, 0.2)
            
            # 红线检查：高负债自动降级
            if dti > 0.7:
                risk_level = min(risk_level, 2)
            
            # 红线检查：应急资金不足但持仓保守
            if emergency_coverage < 1.0 and r1_r2_ratio > 0.95:
                risk_level = 2
            
            data.append({
                'user_id': f'USER_{_:06d}',
                'income_volatility': max(0, income_volatility),
                'surplus_rate': np.clip(surplus_rate, 0, 1),
                'emergency_coverage': max(0, emergency_coverage),
                'dti': np.clip(dti, 0, 1),
                'repayment_pressure': np.clip(repayment_pressure, 0, 1),
                'r1_r2_holding_ratio': np.clip(r1_r2_ratio, 0, 1),
                'r4_r5_holding_ratio': np.clip(r4_r5_ratio, 0, 1),
                'trading_frequency': int(trading_frequency),
                'leverage_usage': int(leverage_usage),
                'single_product_concentration': np.clip(concentration, 0, 1),
                'rigid_expense_ratio': np.clip(rigid_expense_ratio, 0, 1),
                'risk_level': risk_level
            })
        
        df = pd.DataFrame(data)
        df.to_csv(output_file, index=False, encoding='utf-8-sig')
        print(f"✓ 已生成 {n_samples} 条模拟数据，保存至 {output_file}")
        print(f"\n风险等级分布:")
        print(df['risk_level'].value_counts().sort_index())
        
        return df
    
    def load_data(self, filepath):
        """加载数据"""
        df = pd.read_csv(filepath)
        print(f"✓ 已加载数据: {df.shape[0]} 行, {df.shape[1]} 列")
        return df
    
    def prepare_features(self, df):
        """准备特征和标签"""
        # 特征列
        feature_cols = [
            'income_volatility', 'surplus_rate', 'emergency_coverage',
            'dti', 'repayment_pressure', 'r1_r2_holding_ratio',
            'r4_r5_holding_ratio', 'trading_frequency', 'leverage_usage',
            'single_product_concentration', 'rigid_expense_ratio'
        ]
        
        X = df[feature_cols]
        y = df['risk_level']
        
        self.feature_names = feature_cols
        
        return X, y
    
    def train_model(self, X_train, y_train, use_grid_search=False):
        """
        训练随机森林模型
        
        参数:
            X_train: 训练特征
            y_train: 训练标签
            use_grid_search: 是否使用网格搜索优化参数
        """
        if use_grid_search:
            print("正在进行网格搜索优化参数...")
            param_grid = {
                'n_estimators': [100, 200, 300],
                'max_depth': [10, 15, 20, None],
                'min_samples_split': [2, 5, 10],
                'min_samples_leaf': [1, 2, 4]
            }
            
            rf = RandomForestClassifier(random_state=42)
            grid_search = GridSearchCV(rf, param_grid, cv=5, scoring='accuracy', n_jobs=-1)
            grid_search.fit(X_train, y_train)
            
            self.model = grid_search.best_estimator_
            print(f"最佳参数: {grid_search.best_params_}")
            print(f"最佳交叉验证得分: {grid_search.best_score_:.4f}")
        else:
            # 使用默认优化参数
            self.model = RandomForestClassifier(
                n_estimators=200,
                max_depth=20,
                min_samples_split=5,
                min_samples_leaf=2,
                random_state=42,
                n_jobs=-1
            )
            self.model.fit(X_train, y_train)
            print("✓ 模型训练完成")
    
    def evaluate_model(self, X_test, y_test):
        """评估模型性能"""
        y_pred = self.model.predict(X_test)
        
        print("\n" + "="*60)
        print("模型评估结果")
        print("="*60)
        
        # 准确率
        accuracy = accuracy_score(y_test, y_pred)
        print(f"\n整体准确率: {accuracy:.4f}")
        
        # 分类报告
        print("\n详细分类报告:")
        target_names = [f'R{i}-{self.risk_levels[i].split("-")[1]}' for i in range(1, 6)]
        print(classification_report(y_test, y_pred, target_names=target_names))
        
        # 混淆矩阵
        cm = confusion_matrix(y_test, y_pred)
        
        return y_pred, cm
    
    def plot_confusion_matrix(self, cm):
        """绘制混淆矩阵"""
        plt.figure(figsize=(10, 8))
        sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
                    xticklabels=[f'R{i}' for i in range(1, 6)],
                    yticklabels=[f'R{i}' for i in range(1, 6)])
        plt.title('风险等级预测混淆矩阵', fontsize=14, fontweight='bold')
        plt.ylabel('真实等级', fontsize=12)
        plt.xlabel('预测等级', fontsize=12)
        plt.tight_layout()
        plt.savefig('confusion_matrix.png', dpi=300, bbox_inches='tight')
        print("\n✓ 混淆矩阵已保存至 confusion_matrix.png")
        plt.show()
    
    def plot_feature_importance(self):
        """绘制特征重要性"""
        feature_importance = pd.DataFrame({
            'feature': self.feature_names,
            'importance': self.model.feature_importances_
        }).sort_values('importance', ascending=False)
        
        # 中文特征名映射
        feature_name_map = {
            'income_volatility': '收入波动系数',
            'surplus_rate': '月均结余率',
            'emergency_coverage': '应急资金覆盖倍数',
            'dti': '总负债收入比',
            'repayment_pressure': '还款压力系数',
            'r1_r2_holding_ratio': 'R1-R2持仓占比',
            'r4_r5_holding_ratio': 'R4-R5持仓占比',
            'trading_frequency': '交易频率',
            'leverage_usage': '杠杆使用',
            'single_product_concentration': '单一产品集中度',
            'rigid_expense_ratio': '刚性支出占比'
        }
        
        feature_importance['feature_cn'] = feature_importance['feature'].map(feature_name_map)
        
        plt.figure(figsize=(12, 6))
        plt.barh(range(len(feature_importance)), feature_importance['importance'])
        plt.yticks(range(len(feature_importance)), feature_importance['feature_cn'])
        plt.xlabel('重要性得分', fontsize=12)
        plt.title('特征重要性排名', fontsize=14, fontweight='bold')
        plt.gca().invert_yaxis()
        plt.tight_layout()
        plt.savefig('feature_importance.png', dpi=300, bbox_inches='tight')
        print("✓ 特征重要性图已保存至 feature_importance.png")
        plt.show()
        
        print("\n特征重要性排名:")
        print(feature_importance[['feature_cn', 'importance']].to_string(index=False))
    
    def predict_single_user(self, user_data):
        """
        预测单个用户的风险等级
        
        参数:
            user_data: 字典格式的用户数据
        """
        # 转换为DataFrame
        df = pd.DataFrame([user_data])
        
        # 预测
        prediction = self.model.predict(df)[0]
        probabilities = self.model.predict_proba(df)[0]
        
        print("\n" + "="*60)
        print("用户风险等级评估结果")
        print("="*60)
        print(f"\n预测风险等级: {self.risk_levels[prediction]}")
        print(f"\n各等级概率分布:")
        for i, prob in enumerate(probabilities, 1):
            print(f"  {self.risk_levels[i]}: {prob:.2%}")
        
        # 生成优化建议
        self._generate_recommendations(user_data, prediction)
        
        return prediction, probabilities
    
    def _generate_recommendations(self, user_data, risk_level):
        """生成优化建议"""
        print("\n优化建议:")
        
        recommendations = []
        
        # 应急资金建议
        if user_data['emergency_coverage'] < 3:
            recommendations.append(
                f"• 应急资金不足：当前仅覆盖 {user_data['emergency_coverage']:.1f} 个月支出，"
                "建议优先储备至少3个月的应急资金"
            )
        
        # 负债压力建议
        if user_data['dti'] > 0.5:
            recommendations.append(
                f"• 负债压力较高：负债收入比为 {user_data['dti']:.1%}，"
                "建议控制负债，优先偿还高利率债务"
            )
        
        # 投资集中度建议
        if user_data['single_product_concentration'] > 0.5:
            recommendations.append(
                f"• 投资过于集中：单一产品占比 {user_data['single_product_concentration']:.1%}，"
                "建议分散投资降低风险"
            )
        
        # 风险等级匹配建议
        if risk_level <= 2 and user_data['r4_r5_holding_ratio'] > 0.2:
            recommendations.append(
                "• 风险承受能力较低，但持有较多高风险产品，建议调整投资组合，增加稳健型产品"
            )
        
        if not recommendations:
            recommendations.append("• 您的财务状况良好,请继续保持!")
        
        for rec in recommendations:
            print(rec)


def main():
    """主函数"""
    print("="*60)
    print("基于随机森林的用户风险等级评估系统")
    print("="*60)
    
    # 初始化模型
    model = RiskAssessmentModel()
    
    # 1. 生成模拟数据
    print("\n[步骤 1] 生成模拟数据集...")
    df = model.generate_simulation_data(n_samples=5000, output_file='risk_assessment_data.csv')
    
    # 2. 数据探索
    print("\n[步骤 2] 数据概览:")
    print(df.describe())
    
    # 3. 准备训练数据
    print("\n[步骤 3] 准备训练数据...")
    X, y = model.prepare_features(df)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"训练集: {X_train.shape[0]} 样本")
    print(f"测试集: {X_test.shape[0]} 样本")
    
    # 4. 训练模型
    print("\n[步骤 4] 训练随机森林模型...")
    model.train_model(X_train, y_train, use_grid_search=False)
    
    # 5. 交叉验证
    print("\n[步骤 5] 5折交叉验证...")
    cv_scores = cross_val_score(model.model, X_train, y_train, cv=5, scoring='accuracy')
    print(f"交叉验证得分: {cv_scores}")
    print(f"平均得分: {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")
    
    # 6. 评估模型
    print("\n[步骤 6] 评估模型性能...")
    y_pred, cm = model.evaluate_model(X_test, y_test)
    
    # 7. 可视化
    print("\n[步骤 7] 生成可视化图表...")
    model.plot_confusion_matrix(cm)
    # model.plot_feature_importance()
    
    # 8. 单用户预测示例
    print("\n[步骤 8] 单用户预测示例...")
    
    # 示例1: R2稳健型用户
    user_example_1 = {
        'income_volatility': 0.25,
        'surplus_rate': 0.35,
        'emergency_coverage': 4.5,
        'dti': 0.35,
        'repayment_pressure': 0.25,
        'r1_r2_holding_ratio': 0.85,
        'r4_r5_holding_ratio': 0.05,
        'trading_frequency': 8,
        'leverage_usage': 0,
        'single_product_concentration': 0.35,
        'rigid_expense_ratio': 0.45
    }
    
    model.predict_single_user(user_example_1)
    
    # 示例2: R4进取型用户
    print("\n" + "-"*60)
    user_example_2 = {
        'income_volatility': 0.65,
        'surplus_rate': 0.15,
        'emergency_coverage': 1.5,
        'dti': 0.55,
        'repayment_pressure': 0.42,
        'r1_r2_holding_ratio': 0.30,
        'r4_r5_holding_ratio': 0.60,
        'trading_frequency': 35,
        'leverage_usage': 1,
        'single_product_concentration': 0.58,
        'rigid_expense_ratio': 0.28
    }
    
    model.predict_single_user(user_example_2)
    
    print("\n" + "="*60)
    print("评估完成!")
    print("="*60)


if __name__ == "__main__":
    main()
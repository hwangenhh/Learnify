const financialModel = require("../models/financialModel");

exports.getStats = async (req, res) => {
    try {
        const stats = await financialModel.getGlobalStats();
        res.json(stats);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi lấy thống kê tài chính" });
    }
};

exports.listWithdrawals = async (req, res) => {
    try {
        const withdrawals = await financialModel.getAllWithdrawals();
        res.json(withdrawals);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi lấy danh sách yêu cầu rút tiền" });
    }
};

exports.processWithdrawal = async (req, res) => {
    try {
        const { id, status, note } = req.body;
        if (!id || !status) return res.status(400).json({ message: "Thiếu thông tin" });

        await financialModel.updateWithdrawalStatus(id, status, note);
        res.json({ message: "Đã cập nhật trạng thái yêu cầu rút tiền" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi xử lý yêu cầu rút tiền" });
    }
};

exports.getSettings = async (req, res) => {
    try {
        const settings = await financialModel.getSettings();
        res.json(settings);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi lấy cấu hình" });
    }
};

exports.updateSetting = async (req, res) => {
    try {
        const { setting_key, setting_value } = req.body;
        if (!setting_key) return res.status(400).json({ message: "Thiếu key" });

        await financialModel.updateSetting(setting_key, setting_value);
        res.json({ message: "Cập nhật cấu hình thành công" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Lỗi khi cập nhật cấu hình" });
    }
};

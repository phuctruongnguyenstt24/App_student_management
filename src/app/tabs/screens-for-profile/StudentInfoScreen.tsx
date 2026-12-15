// screens/StudentInfoScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
 
import { styles as globalStyles } from '../../../a_styles/style_student_info';
import { API_URL } from '../../../config/api';
import { useAuth } from '../../../contexts/AuthContext';

// Các trường sinh viên được phép yêu cầu cập nhật
// key dạng 'personalInfo.cccd' khớp với đường dẫn trường lồng trong model Student
const EDITABLE_FIELDS = [
  { key: 'fullName', label: 'Họ và tên', get: (s: any) => s?.fullName },
  { key: 'gender', label: 'Giới tính', get: (s: any) => s?.gender },
  { key: 'dateOfBirth', label: 'Ngày sinh', get: (s: any) => s?.dateOfBirth },

  { key: 'phone', label: 'SĐT', get: (s: any) => s?.phone },
  { key: 'address', label: 'Địa chỉ', get: (s: any) => s?.address },
  { key: 'placeOfBirth', label: 'Nơi sinh', get: (s: any) => s?.placeOfBirth },
  { key: 'personalInfo.cccd', label: 'CCCD', get: (s: any) => s?.personalInfo?.cccd },
  { key: 'personalInfo.ethnicity', label: 'Dân tộc', get: (s: any) => s?.personalInfo?.ethnicity },
  { key: 'personalInfo.nationality', label: 'Quốc tịch', get: (s: any) => s?.personalInfo?.nationality },
];

export default function StudentInfoScreen() {
  const { user } = useAuth();
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // State cho chức năng yêu cầu cập nhật thông tin
  const [modalVisible, setModalVisible] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.studentId) {
      loadStudent();
    }
  }, [user]);

  const loadStudent = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(
        `${API_URL}/students/${user?.id}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const data = await response.json();
      if (data.success) {
        setStudent(data.student);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    const init: Record<string, string> = {};
    EDITABLE_FIELDS.forEach(f => {
      init[f.key] = String(f.get(student) ?? '');
    });
    setValues(init);
    setNotes('');
    setModalVisible(true);
  };

  const handleSubmitRequest = async () => {
    // Chỉ gửi những trường đã thay đổi
    const data: Record<string, string> = {};
    EDITABLE_FIELDS.forEach(f => {
      const oldVal = String(f.get(student) ?? '');
      const newVal = (values[f.key] ?? '').trim();
      if (newVal !== oldVal) data[f.key] = newVal;
    });
    const fields = Object.keys(data);

    if (fields.length === 0) {
      Alert.alert('Chưa có thay đổi', 'Vui lòng chỉnh sửa ít nhất một thông tin');
      return;
    }
    if (!notes.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập lý do cập nhật');
      return;
    }

    try {
      setSubmitting(true);
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/students/update-requests`, { // ⚠️ khớp với route backend
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields, data, notes: notes.trim() })
      });
      const result = await response.json();
      if (result.success) {
        Alert.alert('Thành công', 'Yêu cầu đã được gửi, vui lòng chờ admin xét duyệt');
        setModalVisible(false);
      } else {
        Alert.alert('Lỗi', result.message || 'Không thể gửi yêu cầu');
      }
    } catch (error) {
      console.log(error);
      Alert.alert('Lỗi', 'Không thể kết nối đến máy chủ');
    } finally {
      setSubmitting(false);
    }
  };

  const studentInfo = [
    { label: 'Trạng thái', value: student?.status === 'active' ? 'Đang học' : 'Nghỉ học' },
    { label: 'Họ và tên', value: student?.fullName ?? '' },
    { label: 'MSSV', value: student?.studentId ?? '' },
    { label: 'Giới tính', value: student?.gender ?? '' },
    { label: 'Ngày sinh', value: student?.dateOfBirth ?? '' },
    { label: 'Lớp', value: student?.class ?? '' },
    { label: 'Khoa', value: student?.facultyId?.name ?? '' },
    { label: 'Chuyên ngành', value: student?.departmentId?.name ?? '' },
    { label: 'Bậc đào tạo', value: student?.academicInfo?.trainingLevel ?? '' },
    { label: 'Khóa', value: student?.course ?? '' },
    { label: 'Email', value: student?.email ?? '' },
    { label: 'SĐT', value: student?.phone ?? '' },
    { label: 'Địa chỉ', value: student?.address ?? '' },
    { label: 'Nơi sinh', value: student?.placeOfBirth ?? '' },
    { label: 'CCCD', value: student?.personalInfo?.cccd ?? '' },
    { label: 'Dân tộc', value: student?.personalInfo?.ethnicity ?? '' },
    { label: 'Quốc tịch', value: student?.personalInfo?.nationality ?? '' },
    { label: 'Niên khóa', value: student?.academicInfo?.courseYear ?? '' },
  ];

  const handleBack = () => {
    router.back();
  };

  if (loading) {
    return (
      <SafeAreaView style={globalStyles.container}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#214D8A" />
          <Text style={{ marginTop: 10, color: '#214D8A' }}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container}>
      <View style={globalStyles.header}>
        <TouchableOpacity onPress={handleBack}>
          <Ionicons name='arrow-back' size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={globalStyles.headerTitle}>Thông tin sinh viên</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={globalStyles.card}>
          <View style={globalStyles.avatarContainer}>
            <Image
              source={
                student?.avatar
                  ? { uri: student.avatar }
                  : require('../../../../assets/images/Nhan_imported_image/account_circle_withbackground.png')
              }
              style={globalStyles.avatar}
            />
          </View>

          <Text style={globalStyles.name}>{student?.fullName}</Text>
          <Text style={globalStyles.studentId}>MSSV: {student?.studentId}</Text>

          <View style={globalStyles.infoContainer}>
            {studentInfo.map((item, index) => (
              <View key={index} style={globalStyles.row}>
                <Text style={globalStyles.label}>{item.label}</Text>
                <Text style={globalStyles.value}>{item.value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Nút yêu cầu cập nhật thông tin */}
        <TouchableOpacity style={localStyles.requestBtn} onPress={openModal}>
          <Ionicons name="create-outline" size={20} color="#fff" />
          <Text style={localStyles.requestBtnText}>Yêu cầu cập nhật thông tin</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal yêu cầu cập nhật */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={localStyles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[localStyles.modalBox, { maxHeight: '90%' }]}>
            <Text style={localStyles.modalTitle}>Yêu cầu cập nhật thông tin</Text>

            <ScrollView keyboardShouldPersistTaps="handled">
              {EDITABLE_FIELDS.map(f => {
                const changed = (values[f.key] ?? '').trim() !== String(f.get(student) ?? '');
                return (
                  <View key={f.key}>
                    <Text style={localStyles.fieldLabel}>
                      {f.label}{changed ? ' • đã sửa' : ''}
                    </Text>
                    <TextInput
                      style={[localStyles.input, changed && { borderColor: '#214D8A' }]}
                      value={values[f.key] ?? ''}
                      onChangeText={t => setValues(prev => ({ ...prev, [f.key]: t }))}
                    />
                  </View>
                );
              })}

              <Text style={localStyles.fieldLabel}>Lý do cập nhật</Text>
              <TextInput
                style={[localStyles.input, { height: 80, textAlignVertical: 'top' }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Ví dụ: Đổi số điện thoại, nhập sai khi đăng ký..."
                multiline
              />
            </ScrollView>

            <View style={{ flexDirection: 'row', marginTop: 16 }}>
              <TouchableOpacity
                style={[localStyles.btn, { backgroundColor: '#E5E7EB', marginRight: 10 }]}
                onPress={() => setModalVisible(false)}
                disabled={submitting}
              >
                <Text style={{ color: '#333' }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[localStyles.btn, { backgroundColor: '#214D8A' }]}
                onPress={handleSubmitRequest}
                disabled={submitting}
              >
                {submitting
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={{ color: '#fff' }}>Gửi yêu cầu</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  requestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#214D8A',
    margin: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  requestBtnText: { color: '#fff', fontWeight: '600', fontSize: 15, marginLeft: 8 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#214D8A', marginBottom: 14 },
  fieldLabel: { fontSize: 13, color: '#666', marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
  },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
});
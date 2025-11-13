import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  Modal,
  TextInput,
  Image,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";

export default function Users() {
  const navigation = useNavigation();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [requestModalVisible, setRequestModalVisible] = useState(false);
  const [requests, setRequests] = useState([]);
  const [ellipsisModalVisible, setEllipsisModalVisible] = useState(false);
  const [addUserModalVisible, setAddUserModalVisible] = useState(false);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const [confirmSuspendVisible, setConfirmSuspendVisible] = useState(false);

  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    phone: "",
    role: "accountant",
    status: "active",
    password: "",
    profile_picture: null,
  });

  const BASE_URL = "http://172.20.10.2:8000/api";
  const API_BASE = "http://172.20.10.2:8000/api/auth";

  // ─── Fetch Users ─────────────────────────────
  const fetchUsers = async () => {
    try {
      const token = await AsyncStorage.getItem("access_token");
      if (!token) return Alert.alert("Error", "No token found! Login again.");

      const res = await axios.get(`${API_BASE}/users/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setUsers(res.data);
    } catch (err) {
      console.log("Fetch Users Error:", err.response?.data || err);
      Alert.alert("Error", "Failed to fetch users");
    }
  };

  const getToken = async () => await AsyncStorage.getItem("access_token");

  // ─── Pick Profile Image ─────────────────────────────
  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted)
      return alert("Permission to access gallery is required!");

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      if (selectedUser)
        setSelectedUser({ ...selectedUser, profile_picture: uri });
      else setNewUser({ ...newUser, profile_picture: uri });
    }
  };

  // ─── Save User (Add or Update) ─────────────────────────────
  const handleSaveUser = async () => {
    try {
      const token = await getToken();
      if (!token) return Alert.alert("Error", "No token found! Login again.");

      const formData = new FormData();
      formData.append(
        "username",
        selectedUser ? selectedUser.username : newUser.username
      );
      formData.append(
        "email",
        selectedUser ? selectedUser.email : newUser.email
      );
      formData.append(
        "phone",
        selectedUser ? selectedUser.phone : newUser.phone
      );
      formData.append(
        "role",
        selectedUser ? selectedUser.role : newUser.role
      );
      if (!selectedUser) formData.append("password", newUser.password);

      const profileUri = selectedUser
        ? selectedUser.profile_picture
        : newUser.profile_picture;

      if (profileUri && !profileUri.startsWith("http")) {
        const filename = profileUri.split("/").pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";
        formData.append("profile_picture", {
          uri: profileUri,
          name: filename,
          type,
        });
      }

      if (selectedUser) {
        await axios.patch(`${API_BASE}/users/${selectedUser.id}/`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        Alert.alert("Success", "User updated successfully!");
      } else {
        await axios.post(`${API_BASE}/register/`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        Alert.alert("Success", "User added successfully!");
      }

      setUpdateModalVisible(false);
      setAddUserModalVisible(false);
      setSelectedUser(null);
      setNewUser({
        username: "",
        email: "",
        phone: "",
        role: "accountant",
        status: "active",
        password: "",
        profile_picture: null,
      });
      fetchUsers();
    } catch (err) {
      console.log("Save Error:", err.response?.data || err);
      Alert.alert("Error", "Failed to save user");
    }
  };

  // ─── Delete User ─────────────────────────────
  const handleDeleteUser = async () => {
    try {
      const token = await getToken();
      await axios.delete(`${API_BASE}/users/${selectedUser.id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConfirmDeleteVisible(false);
      setEllipsisModalVisible(false);
      fetchUsers();
    } catch (err) {
      console.log("Delete Error:", err.response?.data || err);
      Alert.alert("Error", "Failed to delete user");
    }
  };

  // ─── Suspend User ─────────────────────────────
const handleSuspendUser = async () => {
  try {
    const token = await getToken();

    const formData = new FormData();
    formData.append("username", selectedUser.username);
    formData.append("email", selectedUser.email);
    formData.append("phone", selectedUser.phone);
    formData.append("role", selectedUser.role);
    formData.append("status", "suspended");

    // Include profile picture only if it exists
    if (selectedUser.profile_picture && !selectedUser.profile_picture.startsWith("http")) {
      const uri = selectedUser.profile_picture;
      const filename = uri.split("/").pop();
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : "image/jpeg";
      formData.append("profile_picture", {
        uri,
        name: filename,
        type,
      });
    }

    await axios.patch(`${API_BASE}/users/${selectedUser.id}/`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    });

    setConfirmSuspendVisible(false);
    setEllipsisModalVisible(false);
    fetchUsers();
    Alert.alert("Success", `${selectedUser.username} has been suspended.`);
  } catch (err) {
    console.log("Suspend Error:", err.response?.data || err);
    Alert.alert("Error", "Failed to suspend user");
  }
};


  useEffect(() => {
    fetchUsers();
    fetchRequests();

  // Poll every 5 seconds (5000ms)
  const interval = setInterval(() => {
    fetchRequests(); // fetch new switch requests
    fetchUsers();    // optional: refresh users list too
  }, 5000);

  // Cleanup interval on unmount
  return () => clearInterval(interval);

  }, []);

  // ─── Fetch Switch Requests ─────────────────────────────
    const fetchRequests = async () => {
      try {
        const token = await AsyncStorage.getItem("access_token");
        if (!token) return;
  
        const res = await axios.get(
          `${BASE_URL}/switch-requests/all/`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
  
        const formatted = res.data.map((r) => ({
          id: r.id.toString(),
          title: "Switch Account",
          message: `${r.user_name} requested to switch to ${r.requested_role}`,
          timestamp: new Date(r.created_at).toLocaleString(),
          status: r.status.charAt(0).toUpperCase() + r.status.slice(1),
        }));
  
        setRequests(formatted);
      } catch (err) {
        console.log("Fetch Requests Error:", err.response?.data || err);
      }
    };
  
     // ✅ NEW: Delete a resolved or ignored request
    const handleDeleteRequest = async (id) => {
      try {
        const token = await AsyncStorage.getItem("access_token");
        await axios.delete(
          `${BASE_URL}/switch-requests/delete/${id}/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        fetchRequests();
      } catch (err) {
        console.log("Delete Request Error:", err.response?.data || err);
      }
    };
  
    // ─── Resolve / Ignore Requests ─────────────────────────────
    const handleResolveRequest = async (id) => {
      try {
        const token = await AsyncStorage.getItem("access_token");
        await axios.put(
          `${BASE_URL}/switch-requests/resolve/${id}/`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setRequestModalVisible(false);
        fetchRequests();
      } catch (err) {
        console.log("Resolve Request Error:", err.response?.data || err);
      }
    };
  
    const handleIgnoreRequest = async (id) => {
      try {
        const token = await AsyncStorage.getItem("access_token");
        await axios.put(
          `${BASE_URL}/switch-requests/ignore/${id}/`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setRequestModalVisible(false);
        fetchRequests();
      } catch (err) {
        console.log("Ignore Request Error:", err.response?.data || err);
      }
    };

  // ─── Render Request Item ─────────────────────────────
    const renderRequestItem = ({ item }) => (
      <View style={styles.notificationItem}>
        <TouchableOpacity
          style={styles.notificationTextContainer}
          onPress={() => {
            if (item.status === "Pending") {
              setSelectedRequest(item);
              setRequestModalVisible(true);
            }
          }}
        >
          <Text style={styles.notificationTitle}>{item.title}</Text>
          <Text style={styles.notificationMessage} numberOfLines={1}>
            {item.message}
          </Text>
  
          <Text
            style={[
              styles.requestStatus,
              item.status === "Resolved"
                ? styles.resolved
                : item.status === "Ignored"
                ? styles.ignored
                : styles.pending,
            ]}
          >
            {item.status}
          </Text>
          <Text style={styles.notificationTimestamp}>{item.timestamp}</Text>
        </TouchableOpacity>
  
        {/* ✅ If pending → the 3 dots menu
            ✅ If resolved/ignored → trash can */}
        {item.status === "Pending" ? (
          <TouchableOpacity onPress={() => {
            setSelectedRequest(item);
            setRequestModalVisible(true);
          }}>
            <Ionicons name="ellipsis-vertical" size={20} color="#E6C367" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => handleDeleteRequest(item.id)}>
            <Ionicons name="trash-outline" size={22} color="#FF4D4D" />
          </TouchableOpacity>
        )}
      </View>
    );

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === "active").length;
  const inactiveUsers = users.filter((u) => u.status !== "active").length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Text style={styles.headerTitle}>Users Management</Text>
          <TouchableOpacity
            style={styles.settingsIcon}
            onPress={() => navigation.navigate("Settings")}
          >
            <Ionicons name="settings-outline" size={24} color="#E6C367" />
          </TouchableOpacity>
        </View>

        {/* Cards */}
        <View style={styles.cardFullWidth}>
          <Ionicons name="people" size={28} color="#E6C367" />
          <Text style={styles.cardNumber}>{totalUsers}</Text>
          <Text style={styles.cardLabel}>Total Users</Text>
        </View>

        <View style={styles.twoCardsContainer}>
          <View style={styles.cardHalf}>
            <Ionicons name="person-circle" size={28} color="#00D26A" />
            <Text style={styles.cardNumber}>{activeUsers}</Text>
            <Text style={styles.cardLabel}>Active Users</Text>
          </View>
          <View style={styles.cardHalf}>
            <Ionicons name="person-remove" size={28} color="#FF4D4D" />
            <Text style={styles.cardNumber}>{inactiveUsers}</Text>
            <Text style={styles.cardLabel}>Inactive Users</Text>
          </View>
        </View>

        {/* Manage Users Header */}
        <View style={styles.manageHeader}>
          <Text style={styles.manageTitle}>Manage Users</Text>
          <TouchableOpacity
            style={styles.addUserButton}
            onPress={() => {
              setSelectedUser(null);
              setNewUser({
                username: "",
                email: "",
                phone: "",
                role: "accountant",
                status: "active",
                password: "",
                profile_picture: null,
              });
              setAddUserModalVisible(true);
            }}
          >
            <Text style={styles.addUserButtonText}>+ Add User</Text>
          </TouchableOpacity>
        </View>

        {/* Users Table */}
        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.nameCell]}>Name</Text>
            <Text style={[styles.tableHeaderText, styles.roleCell]}>Role</Text>
            <Text style={[styles.tableHeaderText, styles.statusCell]}>
              Status
            </Text>
            <Text style={[styles.tableHeaderText, styles.actionCell]}></Text>
          </View>

          <FlatList
            data={users}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.tableRow}>
                {/* Profile + Name */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: 2,
                  }}
                >
                  <Image
                    source={
                      item.profile_picture
                        ? { uri: item.profile_picture }
                        : require("../../aureon/assets/images/icon.png")
                    }
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      marginRight: 8,
                    }}
                  />
                  <Text style={[styles.tableCell, styles.nameCell]}>
                    {item.username}
                  </Text>
                </View>

                <Text style={[styles.tableCell, styles.roleCell]}>
                  {item.role}
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    styles.statusCell,
                    item.status === "active"
                      ? styles.activeStatus
                      : styles.inactiveStatus,
                  ]}
                >
                  {item.status}
                </Text>

                <TouchableOpacity
                  style={styles.manageButton}
                  onPress={() => {
                    setSelectedUser(item);
                    setEllipsisModalVisible(true);
                  }}
                >
                  <Ionicons
                    name="ellipsis-vertical"
                    size={18}
                    color="#E6C367"
                  />
                </TouchableOpacity>
              </View>
            )}
            scrollEnabled={false}
          />
        </View>
      {/* Manage Requests */}
          <Text style={styles.manageTitle}>Manage Requests</Text>
          <FlatList
            data={requests}
            renderItem={renderRequestItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            style={styles.requestsList}
          />
    </ScrollView>
  
        {/* Request Modal */}
        <Modal transparent visible={requestModalVisible} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <TouchableOpacity
                style={styles.modalCloseIcon}
                onPress={() => setRequestModalVisible(false)}
              >
                <Ionicons name="close" size={22} color="#FFF" />
              </TouchableOpacity>
              {selectedRequest && (
                <>
                  <Text style={styles.modalName}>{selectedRequest.title}</Text>
                  <Text style={styles.modalInfo}>{selectedRequest.message}</Text>
                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.updateBtn]}
                      onPress={() => handleResolveRequest(selectedRequest.id)}
                    >
                      <Ionicons name="checkmark-done-outline" size={18} color="#FFF" />
                      <Text style={styles.modalBtnText}>Resolve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.deleteBtn]}
                      onPress={() => handleIgnoreRequest(selectedRequest.id)}
                    >
                      <Ionicons name="close-circle-outline" size={18} color="#FFF" />
                      <Text style={styles.modalBtnText}>Ignore</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </View>
        </Modal>

      {/* ───────── Ellipsis Modal ───────── */}
      <Modal transparent visible={ellipsisModalVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.modalCloseIcon}
              onPress={() => setEllipsisModalVisible(false)}
            >
              <Ionicons name="close" size={22} color="#FFF" />
            </TouchableOpacity>

            {selectedUser && (
              <>
                {/* Profile picture */}
                <Image
                  source={
                    selectedUser.profile_picture
                      ? { uri: selectedUser.profile_picture }
                      : require("../../aureon/assets/images/icon.png")
                  }
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    alignSelf: "center",
                    marginBottom: 10,
                    borderWidth: 2,
                    borderColor: "#E6C367",
                  }}
                />

                <Text style={styles.modalName}>{selectedUser.username}</Text>

                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Email:</Text>
                  <Text style={styles.infoValue}>{selectedUser.email}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Phone:</Text>
                  <Text style={styles.infoValue}>{selectedUser.phone}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Role:</Text>
                  <Text style={styles.infoValue}>{selectedUser.role}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Status:</Text>
                  <Text
                    style={[
                      styles.infoValue,
                      selectedUser.status === "active"
                        ? styles.activeStatus
                        : styles.inactiveStatus,
                    ]}
                  >
                    {selectedUser.status}
                  </Text>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.deleteBtn]}
                    onPress={() => setConfirmDeleteVisible(true)}
                  >
                    <Ionicons name="trash-outline" size={18} color="#FFF" />
                    <Text style={styles.modalBtnText}>Delete</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.suspendBtn]}
                    onPress={() => setConfirmSuspendVisible(true)}
                  >
                    <Ionicons
                      name="pause-circle-outline"
                      size={18}
                      color="#FFF"
                    />
                    <Text style={styles.modalBtnText}>Suspend</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.updateBtn]}
                    onPress={() => {
                      setUpdateModalVisible(true);
                      setEllipsisModalVisible(false);
                    }}
                  >
                    <Ionicons name="create-outline" size={18} color="#FFF" />
                    <Text style={styles.modalBtnText}>Update</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ───────── Add / Update User Modal ───────── */}
      <Modal
        transparent
        visible={updateModalVisible || addUserModalVisible}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.modalCloseIcon}
              onPress={() => {
                setUpdateModalVisible(false);
                setAddUserModalVisible(false);
              }}
            >
              <Ionicons name="close" size={22} color="#FFF" />
            </TouchableOpacity>

            <Text style={styles.modalName}>
              {selectedUser ? "Update User" : "Add New User"}
            </Text>

            {/* Profile Picker */}
            <TouchableOpacity
              onPress={pickImage}
              style={{ alignSelf: "center", marginBottom: 12 }}
            >
              <Image
                source={
                  selectedUser
                    ? selectedUser.profile_picture
                      ? { uri: selectedUser.profile_picture }
                      : require("../../aureon/assets/images/icon.png")
                    : newUser.profile_picture
                    ? { uri: newUser.profile_picture }
                    : require("../../aureon/assets/images/icon.png")
                }
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  borderWidth: 2,
                  borderColor: "#E6C367",
                }}
              />
              <View
                style={{
                  position: "absolute",
                  bottom: 0,
                  right: 0,
                  backgroundColor: "#E6C367",
                  borderRadius: 12,
                  width: 24,
                  height: 24,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Ionicons name="camera" size={16} color="#001F60" />
              </View>
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              value={selectedUser ? selectedUser.username : newUser.username}
              placeholder="Username"
              placeholderTextColor="#ccc"
              onChangeText={(text) =>
                selectedUser
                  ? setSelectedUser({ ...selectedUser, username: text })
                  : setNewUser({ ...newUser, username: text })
              }
            />

            <TextInput
              style={[styles.input, { opacity: selectedUser ? 0.6 : 1 }]}
              value={selectedUser ? selectedUser.email : newUser.email}
              placeholder="Email"
              placeholderTextColor="#ccc"
              editable={!selectedUser}
              onChangeText={(text) =>
                selectedUser
                  ? setSelectedUser({ ...selectedUser, email: text })
                  : setNewUser({ ...newUser, email: text })
              }
            />

            <TextInput
              style={styles.input}
              value={selectedUser ? selectedUser.phone : newUser.phone}
              placeholder="Phone"
              placeholderTextColor="#ccc"
              onChangeText={(text) =>
                selectedUser
                  ? setSelectedUser({ ...selectedUser, phone: text })
                  : setNewUser({ ...newUser, phone: text })
              }
            />

            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedUser ? selectedUser.role : newUser.role}
                onValueChange={(value) =>
                  selectedUser
                    ? setSelectedUser({ ...selectedUser, role: value })
                    : setNewUser({ ...newUser, role: value })
                }
                dropdownIconColor="#E6C367"
                style={styles.picker}
              >
                <Picker.Item label="Accountant" value="accountant" />
                <Picker.Item label="Director" value="director" />
                <Picker.Item label="Admin" value="admin" />
              </Picker>
            </View>

            {!selectedUser && (
              <TextInput
                style={styles.input}
                value={newUser.password}
                placeholder="Password"
                placeholderTextColor="#ccc"
                secureTextEntry
                onChangeText={(text) =>
                  setNewUser({ ...newUser, password: text })
                }
              />
            )}

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSaveUser}
            >
              <Text style={styles.submitButtonText}>
                {selectedUser ? "Update" : "Submit"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Confirm Delete */}
      <Modal transparent visible={confirmDeleteVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalName}>Confirm Delete</Text>
            <Text style={{ color: "#FFF", marginBottom: 10 }}>
              Are you sure you want to delete {selectedUser?.username}?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteBtn]}
                onPress={handleDeleteUser}
              >
                <Text style={styles.modalBtnText}>Yes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.updateBtn]}
                onPress={() => setConfirmDeleteVisible(false)}
              >
                <Text style={styles.modalBtnText}>No</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirm Suspend */}
      <Modal transparent visible={confirmSuspendVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalName}>Confirm Suspend</Text>
            <Text style={{ color: "#FFF", marginBottom: 10 }}>
              Are you sure you want to suspend {selectedUser?.username}?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.suspendBtn]}
                onPress={handleSuspendUser}
              >
                <Text style={styles.modalBtnText}>Yes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.updateBtn]}
                onPress={() => setConfirmSuspendVisible(false)}
              >
                <Text style={styles.modalBtnText}>No</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ───────── Styles ─────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#001F60" },
  scrollContainer: { padding: 16, paddingBottom: 40 },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 30,
    marginBottom: 16,
    position: "relative",
  },
  settingsIcon: { position: "absolute", right: 0, top: 0, padding: 6 },
  headerTitle: { color: "#E6C367", fontSize: 22, fontWeight: "bold" },

  cardFullWidth: {
    backgroundColor: "#0D2B7E",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 12,
    width: "100%",
  },
  twoCardsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  cardHalf: {
    flex: 1,
    backgroundColor: "#0D2B7E",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    marginHorizontal: 5,
  },
  cardNumber: { color: "#FFF", fontSize: 22, fontWeight: "bold" },
  cardLabel: { color: "#E6C367", fontSize: 14, marginTop: 4 },

  manageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  manageTitle: { color: "#E6C367", fontSize: 20, fontWeight: "bold" },
  addUserButton: {
    backgroundColor: "#E6C367",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addUserButtonText: { color: "#001F60", fontWeight: "bold" },

  tableContainer: {
    backgroundColor: "#0D2B7E",
    borderRadius: 12,
    padding: 8,
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E6C367",
  },
  tableHeaderText: { color: "#E6C367", fontWeight: "bold" },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#0A1A3C",
    alignItems: "center",
  },
  tableCell: { color: "#FFF" },
  nameCell: { flex: 2, paddingLeft: 4 },
  roleCell: { flex: 1, textAlign: "center" },
  statusCell: { flex: 1, textAlign: "center" },
  actionCell: { flex: 1, textAlign: "center" },
  manageButton: { paddingHorizontal: 6 },

  activeStatus: { color: "#00D26A", fontWeight: "bold" },
  inactiveStatus: { color: "#FF4D4D", fontWeight: "bold" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "90%",
    backgroundColor: "#001F60",
    borderRadius: 12,
    padding: 16,
  },
  modalCloseIcon: { position: "absolute", right: 12, top: 12 },
  modalName: {
    color: "#E6C367",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 12,
  },

  infoRow: { flexDirection: "row", marginBottom: 5 },
  infoLabel: { color: "#E6C367", width: 80 },
  infoValue: { color: "#FFF", flex: 1 },

  modalActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 12,
  },
  modalButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginVertical: 4,
  },
  modalBtnText: { color: "#FFF", marginLeft: 6, fontWeight: "bold" },
  deleteBtn: { backgroundColor: "#FF4D4D" },
  suspendBtn: { backgroundColor: "#FFA500" },
  updateBtn: { backgroundColor: "#00D26A" },

  input: {
    backgroundColor: "#0D2B7E",
    color: "#FFF",
    marginBottom: 10,
    borderRadius: 6,
    padding: 10,
  },
  pickerContainer: {
    backgroundColor: "#0D2B7E",
    borderRadius: 6,
    marginBottom: 10,
  },
  picker: { color: "#FFF", height: 50 },
  submitButton: {
    backgroundColor: "#E6C367",
    padding: 12,
    borderRadius: 6,
    alignItems: "center",
    marginTop: 8,
  },
  submitButtonText: { color: "#001F60", fontWeight: "bold" },
  
  // Notifications / Requests
  notificationItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0D2B7E",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  notificationTextContainer: { flex: 1, marginRight: 10 },
  notificationTitle: {
    color: "#E6C367",
    fontWeight: "bold",
    fontSize: 14,
    marginBottom: 2,
  },
  notificationMessage: { color: "#FFF", fontSize: 13 },
  notificationTimestamp: {
    color: "#E6C367",
    fontSize: 11,
    marginTop: 2,
    opacity: 0.8,
  },
  requestStatus: { fontSize: 12, fontWeight: "bold" },
  resolved: { color: "#00D26A" },
  ignored: { color: "#FF4D4D" },
  pending: { color: "#FFD700" },
});

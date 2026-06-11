import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ScrollView
} from "react-native";

import DraggableFlatList from "react-native-draggable-flatlist";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as Speech from "expo-speech";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";

export default function App() {

  // ====================================
  // STATES
  // ====================================

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [newCategory, setNewCategory] = useState("");
  const [mostrarNovaCategoria, setMostrarNovaCategoria] = useState(false);

  const [itemName, setItemName] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedAudio, setSelectedAudio] = useState(null);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  // ====================================
  // SENHA
  // ====================================

  const [modalVisible, setModalVisible] = useState(false);
  const [senha, setSenha] = useState("");

  const [senhaSalva, setSenhaSalva] = useState(null);
  const [criandoSenha, setCriandoSenha] = useState(false);

  const [tipoExclusao, setTipoExclusao] = useState(null);
  const [itemParaExcluir, setItemParaExcluir] = useState(null);
  const [categoriaParaExcluir, setCategoriaParaExcluir] = useState(null);

  const [editandoItem, setEditandoItem] = useState(null);

  const soundRef = useRef(null);

  // ====================================
  // LOAD
  // ====================================

  useEffect(() => {
    loadData();
    carregarSenha();
  }, []);

  useEffect(() => {
    saveData();
  }, [categories]);

  useEffect(() => {
    stopCurrentSound();
    Speech.stop();
  }, [selectedCategory]);

  // ====================================
  // STORAGE
  // ====================================

  const saveData = async () => {

    await AsyncStorage.setItem(
      "DATA",
      JSON.stringify(categories)
    );
  };

  const loadData = async () => {

    const data = await AsyncStorage.getItem("DATA");

    if (data) {
      setCategories(JSON.parse(data));
    }
  };

  // ====================================
  // SENHA
  // ====================================

  const carregarSenha = async () => {

    const senhaStorage =
      await AsyncStorage.getItem("SENHA_APP");

    if (!senhaStorage) {

      setCriandoSenha(true);

    } else {

      setSenhaSalva(senhaStorage);
    }
  };

  const salvarNovaSenha = async () => {

    if (senha.length < 1) {

      Alert.alert("Digite uma senha");
      return;
    }

    await AsyncStorage.setItem(
      "SENHA_APP",
      senha
    );

    setSenhaSalva(senha);

    Alert.alert("Senha criada com sucesso");

    setCriandoSenha(false);

    setSenha("");
  };

  // ====================================
  // CATEGORIA
  // ====================================

  const addCategory = () => {

    if (!newCategory.trim()) return;

    setCategories([
      ...categories,
      {
        id: Date.now().toString(),
        name: newCategory,
        items: []
      }
    ]);

    setNewCategory("");
    setMostrarNovaCategoria(false);
  };

  // ====================================
  // IMAGEM
  // ====================================

  const pickImage = async () => {

    let result =
      await ImagePicker.launchImageLibraryAsync({});

    if (!result.canceled) {

      setSelectedImage(
        result.assets[0].uri
      );
    }
  };

  // ====================================
  // AUDIO
  // ====================================

  const pickAudio = async () => {

    let result =
      await DocumentPicker.getDocumentAsync({
        type: "audio/*"
      });

    if (result.assets) {

      setSelectedAudio(
        result.assets[0].uri
      );
    }
  };

  // ====================================
  // ITEM
  // ====================================

  const addItem = () => {

    if (!itemName || !selectedImage) {

      Alert.alert(
        "Preencha nome e imagem"
      );

      return;
    }

    const novoItem = {

      id: Date.now().toString(),
      name: itemName,
      image: selectedImage,
      sound: selectedAudio
    };

    const updated = categories.map(cat =>
      cat.id === selectedCategory.id
        ? {
            ...cat,
            items: [...cat.items, novoItem]
          }
        : cat
    );

    setCategories(updated);

    limparFormulario();
  };

  const editarItem = () => {

    const updated = categories.map(cat =>
      cat.id === selectedCategory.id
        ? {
            ...cat,
            items: cat.items.map(item =>
              item.id === editandoItem
                ? {
                    ...item,
                    name: itemName,
                    image: selectedImage,
                    sound: selectedAudio
                  }
                : item
            )
          }
        : cat
    );

    setCategories(updated);

    limparFormulario();

    setEditandoItem(null);
  };

  const carregarEdicao = (item) => {

    setItemName(item.name);

    setSelectedImage(item.image);

    setSelectedAudio(item.sound);

    setEditandoItem(item.id);

    setMostrarFormulario(true);
  };

  const limparFormulario = () => {

    setItemName("");

    setSelectedImage(null);

    setSelectedAudio(null);
  };

  // ====================================
  // DELETE
  // ====================================

  const solicitarExclusaoItem = (itemId) => {

    setTipoExclusao("item");

    setItemParaExcluir(itemId);

    setSenha("");

    setModalVisible(true);
  };

  const solicitarExclusaoCategoria = (catId) => {

    setTipoExclusao("categoria");

    setCategoriaParaExcluir(catId);

    setSenha("");

    setModalVisible(true);
  };

  // ====================================
  // CONFIRMAR SENHA
  // ====================================

  const confirmarSenha = () => {

    if (senha !== senhaSalva) {

      Alert.alert("Senha incorreta");

      return;
    }

    // EXCLUIR ITEM
    if (tipoExclusao === "item") {

      const updated = categories.map(cat =>
        cat.id === selectedCategory.id
          ? {
              ...cat,
              items: cat.items.filter(
                item =>
                  item.id !== itemParaExcluir
              )
            }
          : cat
      );

      setCategories(updated);
    }

    // EXCLUIR CATEGORIA
    if (tipoExclusao === "categoria") {

      setCategories(
        categories.filter(
          cat =>
            cat.id !== categoriaParaExcluir
        )
      );

      setSelectedCategory(null);
    }

    cancelarModal();
  };

  const cancelarModal = () => {

    setSenha("");

    setModalVisible(false);
  };

  // ====================================
  // AUDIO
  // ====================================

  const stopCurrentSound = async () => {

    if (soundRef.current) {

      await soundRef.current.stopAsync();

      await soundRef.current.unloadAsync();

      soundRef.current = null;
    }
  };

  const playSound = async (uri) => {

    if (!uri) return;

    await stopCurrentSound();

    const { sound } =
      await Audio.Sound.createAsync({
        uri
      });

    soundRef.current = sound;

    await sound.playAsync();
  };

  const speak = async (item) => {

    Speech.stop();

    await stopCurrentSound();

    Speech.speak(item.name);

    setTimeout(() => {

      playSound(item.sound);

    }, 500);
  };

  // ====================================
  // TELA CATEGORIAS
  // ====================================

  if (!selectedCategory) {

    return (

      <View style={styles.container}>

        <ScrollView
          contentContainerStyle={{
            paddingTop: 20,
            paddingBottom: 120
          }}
          showsVerticalScrollIndicator={false}
        >

          {categories.map(cat => (

            <TouchableOpacity
              key={cat.id}
              style={styles.categoryCard}
              onPress={() =>
                setSelectedCategory(cat)
              }
              onLongPress={() =>
                solicitarExclusaoCategoria(
                  cat.id
                )
              }
            >

              <View
                style={styles.categoryNameArea}
              >

                <Text
                  style={styles.categoryText}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {cat.name}
                </Text>

              </View>

              <View style={styles.thumbsArea}>

                {cat.items
                  .slice(0, 4)
                  .map(item => (

                    <Image
                      key={item.id}
                      source={{
                        uri: item.image
                      }}
                      style={styles.thumb}
                    />

                ))}

              </View>

            </TouchableOpacity>

          ))}

        </ScrollView>

        {/* NOVA CATEGORIA */}

        {mostrarNovaCategoria && (

          <View style={styles.newCategoryBox}>

            <TextInput
              value={newCategory}
              onChangeText={setNewCategory}
              style={styles.input}
              placeholder="Nome da categoria"
              placeholderTextColor="#555"
            />

            <TouchableOpacity
              style={styles.saveCategoryButton}
              onPress={addCategory}
            >

              <Text style={styles.btnText}>
                Salvar Categoria
              </Text>

            </TouchableOpacity>

          </View>

        )}

        {/* BOTÃO FLUTUANTE */}

        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() =>
            setMostrarNovaCategoria(
              !mostrarNovaCategoria
            )
          }
        >

          <Text style={styles.floatingPlus}>
            +
          </Text>

        </TouchableOpacity>

        <SenhaModal />

      </View>
    );
  }

  // ====================================
  // TELA ITENS
  // ====================================

  const currentCategory =
    categories.find(
      c => c.id === selectedCategory.id
    );

  return (

    <View style={styles.container}>

      {/* BOTÕES TOPO */}

      <View style={styles.topButtonsRow}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() =>
            setSelectedCategory(null)
          }
        >

          <Text
            style={styles.smallTopButtonText}
          >
            ⬅ Voltar
          </Text>

        </TouchableOpacity>

        <TouchableOpacity
          style={styles.addButtonTop}
          onPress={() =>
            setMostrarFormulario(
              !mostrarFormulario
            )
          }
        >

          <Text
            style={styles.smallTopButtonText}
          >

            {mostrarFormulario
              ? "✖ Fechar"
              : "＋ Adicionar"}

          </Text>

        </TouchableOpacity>

      </View>

      {/* FORMULÁRIO */}

      {mostrarFormulario && (

        <View style={styles.formContainer}>

          <TextInput
            value={itemName}
            onChangeText={setItemName}
            style={styles.input}
            placeholder="Nome do item"
            placeholderTextColor="#555"
          />

          <View style={styles.buttonsRow}>

            <TouchableOpacity
              style={styles.smallButton}
              onPress={pickImage}
            >

              <Text style={styles.btnText}>
                Imagem
              </Text>

            </TouchableOpacity>

            <TouchableOpacity
              style={styles.smallButton}
              onPress={pickAudio}
            >

              <Text style={styles.btnText}>
                Áudio
              </Text>

            </TouchableOpacity>

          </View>

          {selectedImage && (

            <Image
              source={{
                uri: selectedImage
              }}
              style={styles.preview}
            />

          )}

          <TouchableOpacity
            style={styles.saveButton}
            onPress={
              editandoItem
                ? editarItem
                : addItem
            }
          >

            <Text style={styles.btnText}>

              {editandoItem
                ? "Salvar"
                : "Adicionar Item"}

            </Text>

          </TouchableOpacity>

        </View>

      )}

      {/* LISTA */}

      <DraggableFlatList
        data={currentCategory?.items || []}
        keyExtractor={(item) => item.id}
        numColumns={2}
        renderItem={({ item }) => (

          <TouchableOpacity
            style={styles.card}
            onPress={() => speak(item)}
            onLongPress={() => {

              Alert.alert(
                item.name,
                "Escolha uma opção",
                [
                  {
                    text: "Editar",
                    onPress: () =>
                      carregarEdicao(item)
                  },
                  {
                    text: "Excluir",
                    onPress: () =>
                      solicitarExclusaoItem(
                        item.id
                      )
                  },
                  {
                    text: "Cancelar",
                    style: "cancel"
                  }
                ]
              );

            }}
          >

            <Image
              source={{ uri: item.image }}
              style={styles.image}
            />

            <View
              style={styles.textOverlay}
            >

              <Text style={styles.itemName}>
                {item.name}
              </Text>

            </View>

          </TouchableOpacity>

        )}
      />

      <SenhaModal />

    </View>
  );

  // ====================================
  // MODAL SENHA
  // ====================================

  function SenhaModal() {

    return (

      <Modal
        visible={
          modalVisible || criandoSenha
        }
        transparent={true}
        animationType="fade"
      >

        <View style={styles.modal}>

          <View style={styles.modalBox}>

            <Text
              style={{
                marginBottom: 10,
                fontSize: 18,
                fontWeight: "bold"
              }}
            >

              {criandoSenha
                ? "Crie uma senha"
                : "Digite a senha"}

            </Text>

            <TextInput
              value={senha}
              onChangeText={(text) =>
                setSenha(text)
              }
              secureTextEntry={true}
              keyboardType="numeric"
              inputMode="numeric"
              style={styles.input}
              autoFocus={true}
            />

            <View style={styles.row}>

              {!criandoSenha && (

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={cancelarModal}
                >

                  <Text
                    style={styles.btnText}
                  >
                    Cancelar
                  </Text>

                </TouchableOpacity>

              )}

              <TouchableOpacity
                style={styles.confirmButton}
                onPress={
                  criandoSenha
                    ? salvarNovaSenha
                    : confirmarSenha
                }
              >

                <Text style={styles.btnText}>

                  {criandoSenha
                    ? "Salvar Senha"
                    : "Confirmar"}

                </Text>

              </TouchableOpacity>

            </View>

          </View>

        </View>

      </Modal>
    );
  }
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#0B1F3A",
    paddingHorizontal: 10
  },

  // CATEGORIAS

  categoryCard: {
    backgroundColor: "#FFD54F",
    borderRadius: 16,
    padding: 10,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    elevation: 4,
    minHeight: 78
  },

  categoryNameArea: {
    width: 95,
    marginRight: 6,
    justifyContent: "center"
  },

  categoryText: {
    fontWeight: "bold",
    fontSize: 18,
    color: "#222"
  },

  thumbsArea: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },

  thumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: 4
  },

  // NOVA CATEGORIA

  newCategoryBox: {
    position: "absolute",
    bottom: 100,
    left: 15,
    right: 15,
    backgroundColor: "#13294B",
    padding: 14,
    borderRadius: 18
  },

  // BOTÃO FLUTUANTE

  floatingButton: {
    position: "absolute",
    bottom: 25,
    right: 25,
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#4CAF50",
    justifyContent: "center",
    alignItems: "center",
    elevation: 10
  },

  floatingPlus: {
    color: "#fff",
    fontSize: 38,
    fontWeight: "bold",
    marginTop: -2
  },

  // TOPO ITENS

  topButtonsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8
  },

  backButton: {
    backgroundColor: "#2196F3",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: "center",
    justifyContent: "center"
  },

  addButtonTop: {
    backgroundColor: "#4CAF50",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: "center",
    justifyContent: "center"
  },

  smallTopButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14
  },

  // INPUTS

  input: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    fontSize: 18
  },

  // BOTÕES

  saveCategoryButton: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 10,
    alignItems: "center"
  },

  formContainer: {
    backgroundColor: "#13294B",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10
  },

  buttonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10
  },

  smallButton: {
    flex: 1,
    backgroundColor: "#2196F3",
    padding: 10,
    borderRadius: 10,
    marginHorizontal: 5,
    alignItems: "center"
  },

  saveButton: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 10,
    alignItems: "center"
  },

  btnText: {
    color: "#fff",
    fontWeight: "bold"
  },

  preview: {
    width: 120,
    height: 120,
    borderRadius: 10,
    alignSelf: "center",
    marginBottom: 10
  },

  // ITENS

  card: {
    width: "48%",
    borderRadius: 12,
    margin: 5,
    overflow: "hidden"
  },

  image: {
    width: "100%",
    height: 170
  },

  textOverlay: {
    position: "absolute",
    bottom: 8,
    width: "100%",
    alignItems: "center"
  },

  itemName: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    textShadowColor: "#000",
    textShadowOffset: {
      width: 2,
      height: 2
    },
    textShadowRadius: 6
  },

  // MODAL

  modal: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor:
      "rgba(0,0,0,0.5)"
  },

  modalBox: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 10,
    width: 300
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between"
  },

  cancelButton: {
    flex: 1,
    backgroundColor: "#777",
    padding: 10,
    borderRadius: 10,
    marginRight: 5,
    alignItems: "center"
  },

  confirmButton: {
    flex: 1,
    backgroundColor: "#E53935",
    padding: 10,
    borderRadius: 10,
    marginLeft: 5,
    alignItems: "center"
  }

});
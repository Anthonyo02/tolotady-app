"use client";

import { useState, useMemo, useEffect } from "react";
import { Package, TrendingUp, UserCheck, Plus } from "lucide-react";
import Header from "@/components/Header";
import StatCard from "@/components/StatCard";
import SearchBar from "@/components/SearchBar";
import EquipmentTable from "@/components/EquipmentTable";
import EquipmentModal from "@/components/EquipmentModal";
import { Button } from "@/components/ui/button";
import { Equipment } from "@/types/inventory";
import { toast } from "@/hooks/use-toast";
import Progres from "@/components/Progres";
import { Grid, Typography } from "@mui/material";

/* ================= CONFIG ================= */
const API_URL = "/api";
const STORAGE_KEY = "equipment_data_v1";

/* ================= UTILS ================= */
const isOnline = () => navigator.onLine;
const isSameData = (a: Equipment[], b: Equipment[]) =>
  JSON.stringify(a) === JSON.stringify(b);

/* ================= COMPONENT ================= */
const Index = () => {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [apiData, setApiData] = useState<Equipment[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [responsableFilter, setResponsableFilter] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(
    null
  );
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [formData, setFormData] = useState({
    id: null,
    name: "",
    totalQuantity: 0,
    utiliser: 0,
    preteur: "",
    pret: 0,
    endommagé: 0,
    responsable: "",
  });

  /* ================= LOCAL STORAGE LOAD ================= */
  useEffect(() => {
    const localData = localStorage.getItem(STORAGE_KEY);
    if (localData) {
      try {
        setEquipment(JSON.parse(localData));
      } catch (e) {
        console.error("Erreur parsing localStorage", e);
      }
    }
    setLoading(false);
  }, []);

  /* ================= FETCH API ================= */
  const fetchData = async () => {
    if (!isOnline()) return;
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error("Erreur réseau");
      const data: Equipment[] = await res.json();
      const reversedData = [...data].reverse();
      setApiData(reversedData);

      const localData = localStorage.getItem(STORAGE_KEY);
      const parsedLocal = localData ? JSON.parse(localData) : null;

      if (!parsedLocal) {
        setEquipment(reversedData);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(reversedData));
        return;
      }

      if (!isSameData(parsedLocal, reversedData)) {
        setEquipment(reversedData);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(reversedData));
        setShow(false);
        toast({
          title: "Synchronisation automatique",
          description: "Les données ont été mises à jour depuis le serveur",
        });
      }
    } catch (error) {
      console.error("Erreur fetch:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);



  const handleAddNew = () => {
    setEditingEquipment(null);
    setIsModalOpen(true);
  };

  /* ================= STATS ================= */
  const stats = useMemo(() => {
    // Total matériel : somme de totalQuantity
    const total = equipment.reduce(
      (acc, i) => acc + Number(i.totalQuantity || 0),
      0
    );

    // Matériel en prêt : somme des quantités en prêt
    const totalPret = equipment.reduce(
      (acc, i) => acc + Number(i.pret || 0),
      0
    );

    // Matériel endommagé : somme des quantités endommagées
    const totalendommagé = equipment.reduce(
      (acc, i) => acc + Number(i.endommagé || 0),
      0
    );

    return {
      total,
      totalPret,
      totalendommagé,
    };
  }, [equipment, searchTerm, responsableFilter]);

  /* ================= FILTER ================= */
  const filteredEquipment = useMemo(() => {
    return equipment.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesResponsable =
        responsableFilter === "all" || item.responsable === responsableFilter;
      return matchesSearch && matchesResponsable;
    });
  }, [equipment, searchTerm, responsableFilter]);
  const handleEdit = (item: Equipment) => {
    setEditingEquipment(item);

    setFormData({
      id: item.id,
      name: item.name,
      totalQuantity: item.totalQuantity,
      utiliser: item.utiliser ?? 0,
      preteur: item.preteur ?? "",
      pret: item.pret ?? 0,
      endommagé: item.endommagé ?? 0,
      responsable: item.responsable ?? "",
    });

    setIsModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Chargement...
        <Progres show={show} />
      </div>
    );
  }

  /* ================= RENDER ================= */
  return (
    <>
      <Progres show={show} />

      <div className="min-h-screen bg-background gradient-hero">
        
        <Header />
        <main className="container mx-auto px-6 py-8">
          {/* Dashboard */}
          <section className="mb-12">
            <div className="flex items-center justify-between mb-8">
              <Grid container width={"100%"} justifyContent={"space-between"}>
                {" "}
                <div>
                  <h2 className="text-3xl font-bold mb-2">Tableau de bord</h2>
                  <p className="text-muted-foreground">
                    Vue d'ensemble de votre inventaire
                  </p>
                </div>
                <div style={{ marginTop: 12 }}>
                  <Button
                    style={{ background: "#6B6C33" }}
                    onClick={handleAddNew}
                    disabled={!navigator.onLine} // ⬅ désactive si hors ligne
                    title={
                      !navigator.onLine ? "Mode offline : ajout désactivé" : ""
                    }
                  >
                    <Plus className="mr-2 h-4 w-4 text-white" />
                    <span style={{ color: "white" }}> Ajouter un matériel</span>
                  </Button>
                </div>
              </Grid>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard
                title="Total matériel"
                value={stats.total}
                icon={Package}
                variant="success"
              />
              <StatCard
                title="Matériel en prêt"
                value={stats.totalPret}
                icon={TrendingUp}
                variant="warning"
              />
              <StatCard
                title="Matériel endommagé"
                value={stats.totalendommagé}
                icon={UserCheck}
                variant="error"
              />
            </div>
          </section>

          {/* Inventory */}
          <section>
            <SearchBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              responsableFilter={responsableFilter}
              onResponsableChange={setResponsableFilter}
            />

            <EquipmentTable
              equipment={filteredEquipment}
              reload={fetchData}
              setShow={setShow}
              show={show}
              onEdit={handleEdit}
            />
          </section>
        </main>

        <EquipmentModal
          isOpen={isModalOpen}
          equipment={editingEquipment}
          onClose={() => {
            setIsModalOpen(false);
            setEditingEquipment(null);
          }}
          reload={fetchData}
          setShow={setShow}
        /> 
      </div>
    </>
  );
};

export default Index;

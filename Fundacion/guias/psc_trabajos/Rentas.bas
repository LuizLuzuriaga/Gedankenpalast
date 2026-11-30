Attribute VB_Name = "Rentas"
'==========================================================================
'  CALCULADORA DE RENTAS ACTUARIALES
'  Previsión Social Complementaria - MUCAF 2026-27 - Actividad 1
'  Mario Espinosa, Luiz Luzuriaga y Mario Torralba
'
'  Valor actual esperado (VAE) de una renta de 1 al año pagada en m pagos
'  de 1/m (m = 1, 2, 4 o 12), prepagable o pospagable:
'
'        VAE = suma de  (1/m) * v^k * (probabilidad de que se haga el pago k)
'
'  El pago k se hace en t = k/m años y se descuenta con v^k = (1 + i_m)^(-k),
'  siendo i_m el tipo de interés de un subperiodo. Se paga si sigue vivo
'  quien tiene que estarlo:
'
'     vitalicia y temporal ............... tpx
'     conjunta ........................... tpx * tpy
'     último superviviente ............... tpx + tpy - tpx * tpy
'     reversible (a y, tras fallecer x) .. (1 - tpx) * tpy
'
'  con tpx = l(x+t) / l(x) y fallecimientos repartidos de manera uniforme
'  dentro de cada año de edad: l(a + f) = l(a) - f * d(a).
'==========================================================================
Option Explicit

Private Const OMEGA As Integer = 120        ' última edad de las tablas PER2020
Private Const ANIO_BASE As Integer = 2012   ' año base de las tasas q
Private Const MAX_FILAS As Long = 1500      ' filas que se limpian en la hoja Flujos

' Las siete rentas, en el orden de la lista desplegable
Private Const VITALICIA = 1, TEMPORAL = 2, CONJUNTA = 3, TEMPORAL_CONJUNTA = 4
Private Const ULTIMO_SUPERVIVIENTE = 5, TEMPORAL_ULTIMO = 6, REVERSIBLE = 7

' Datos que se rellenan en la hoja Calculadora
Private Type DatosRenta
    tipo As Integer          ' renta elegida (1 a 7)
    x As Double              ' edad de x (puede tener decimales)
    sexoX As String          ' "Hombre" o "Mujer"
    y As Double
    sexoY As String
    hayY As Boolean          ' True si la edad y el sexo de y son válidos
    n As Double              ' duración de las temporales, en años
    hayN As Boolean          ' True si n es válida (n*m pagos enteros)
    m As Integer             ' pagos al año
    prepagable As Boolean
    iSub As Double           ' tipo de interés de cada subperiodo (i_m)
    cuantia As Double        ' importe anual de la renta
    tabla As Integer         ' 1 a 4, en el orden de la lista de tablas
    anio As Integer          ' año T con el que se aplica la tabla
    generacional As Boolean  ' True: el año de la tasa avanza con la edad
End Type

' Tabla elegida, ya preparada para calcular (columna 1 mujer, 2 hombre)
Private qBase(0 To OMEGA, 1 To 2) As Double
Private lambda(0 To OMEGA, 1 To 2) As Double

' Pagos de la última renta calculada, para la hoja Flujos
Private flujos() As Variant
Private nFlujos As Long


'--------------------------------------------------------------------------
'  BOTONES
'--------------------------------------------------------------------------

' Botón "Calcular": la renta elegida, sus pagos y la tabla de las siete rentas
Public Sub Calcular()
    Dim d As DatosRenta, hc As Worksheet, valor As Double

    If Not LeerDatos(d) Then Exit Sub
    Application.ScreenUpdating = False
    CargarTabla d

    valor = ValorRenta(d, True)      ' True: guarda los pagos para la hoja Flujos

    Set hc = ThisWorkbook.Worksheets("Calculadora")
    hc.Range("ResValor").Value = valor
    hc.Range("ResCuantia").Value = valor * d.cuantia
    hc.Range("ResInteres").Value = d.iSub
    hc.Range("ResPagos").Value = nFlujos
    hc.Range("ResDescripcion").Value = Descripcion(d)

    EscribirFlujos d
    RellenarSieteRentas d
    Application.ScreenUpdating = True
End Sub

' Botón "Restablecer el ejemplo": vuelve a los datos de partida y calcula
Public Sub RestablecerEjemplo()
    With ThisWorkbook.Worksheets("Calculadora")
        .Range("RentaElegida").Value = Lista("ListaRentas").Cells(1).Value
        .Range("EdadX").Value = 65
        .Range("SexoX").Value = "Hombre"
        .Range("EdadY").Value = 62
        .Range("SexoY").Value = "Mujer"
        .Range("Duracion").Value = 20
        .Range("Frecuencia").Value = "Mensual"
        .Range("MomentoPago").Value = "Prepagable"
        .Range("Interes").Value = 0.04
        .Range("TipoInteres").Value = "Efectivo"
        .Range("Cuantia").Value = 12000
        .Range("Tabla").Value = Lista("ListaTablas").Cells(1).Value
        .Range("AnioTabla").Value = 2023
        .Range("UsoTabla").Value = "Año fijo"
    End With
    Calcular
End Sub

Public Sub VerFlujos()
    ThisWorkbook.Worksheets("Flujos").Activate
    ThisWorkbook.Worksheets("Flujos").Range("B8").Select
End Sub

Public Sub VolverCalculadora()
    ThisWorkbook.Worksheets("Calculadora").Activate
    ThisWorkbook.Worksheets("Calculadora").Range("RentaElegida").Select
End Sub


'--------------------------------------------------------------------------
'  CÁLCULO
'--------------------------------------------------------------------------

' Valor actual esperado de la renta de 1 al año (pagos de 1/m)
Private Function ValorRenta(d As DatosRenta, Optional guardar As Boolean = False) As Double
    Dim lx() As Double, ly() As Double, dosVidas As Boolean
    Dim k As Long, kIni As Long, kFin As Long, edadMin As Double
    Dim t As Double, px As Double, py As Double, prob As Double, v As Double, suma As Double

    dosVidas = (d.tipo >= CONJUNTA)
    lx = Supervivientes(d, d.x, d.sexoX)
    If dosVidas Then ly = Supervivientes(d, d.y, d.sexoY)

    ' Prepagable: primer pago hoy (k = 0). Pospagable: al final del primer subperiodo (k = 1).
    If d.prepagable Then kIni = 0 Else kIni = 1

    If EsTemporal(d.tipo) Then
        kFin = kIni + CLng(d.n * d.m) - 1                ' n*m pagos
    Else
        edadMin = d.x                                     ' vitalicia: hasta que la persona más
        If dosVidas And d.y < d.x Then edadMin = d.y      ' joven llega a OMEGA + 1 (no vive nadie)
        kFin = Int((OMEGA + 1 - edadMin) * d.m + 0.000001)
    End If

    nFlujos = 0
    If kFin < kIni Then Exit Function                     ' ningún pago posible
    If guardar Then ReDim flujos(1 To kFin - kIni + 1, 1 To 10)

    For k = kIni To kFin
        t = k / d.m
        px = ProbVivir(lx, d.x, t)
        If dosVidas Then py = ProbVivir(ly, d.y, t)

        Select Case d.tipo
            Case VITALICIA, TEMPORAL:                   prob = px
            Case CONJUNTA, TEMPORAL_CONJUNTA:           prob = px * py
            Case ULTIMO_SUPERVIVIENTE, TEMPORAL_ULTIMO: prob = px + py - px * py
            Case REVERSIBLE:                            prob = (1 - px) * py
        End Select

        v = (1 + d.iSub) ^ (-k)
        suma = suma + (1 / d.m) * v * prob

        nFlujos = nFlujos + 1
        If guardar Then
            flujos(nFlujos, 1) = k
            flujos(nFlujos, 2) = t
            flujos(nFlujos, 3) = d.x + t
            flujos(nFlujos, 4) = px
            If dosVidas Then
                flujos(nFlujos, 5) = d.y + t
                flujos(nFlujos, 6) = py
            End If
            flujos(nFlujos, 7) = prob
            flujos(nFlujos, 8) = v
            flujos(nFlujos, 9) = d.cuantia / d.m
            flujos(nFlujos, 10) = d.cuantia / d.m * prob * v
        End If
    Next k

    ValorRenta = suma
End Function

' Supervivientes l(a) de una persona desde su edad entera hasta OMEGA + 1.
' Empieza en 1 porque solo se usan cocientes l(x+t)/l(x).
' Con la tabla generacional, la tasa de la edad a se toma del año T + (a - edad inicial).
Private Function Supervivientes(d As DatosRenta, edad As Double, sexo As String) As Double()
    Dim l() As Double, a As Integer, a0 As Integer, anio As Integer

    a0 = Int(edad)
    ReDim l(a0 To OMEGA + 1)
    l(a0) = 1
    For a = a0 To OMEGA
        anio = d.anio
        If d.generacional Then anio = d.anio + (a - a0)
        l(a + 1) = l(a) * (1 - TasaMortalidad(a, sexo, anio))
    Next a
    Supervivientes = l
End Function

' q(x, T) = q base 2012 * exp(-lambda * (T - 2012))   (Resolución de la DGSFP de 17/12/2020)
Private Function TasaMortalidad(edad As Integer, sexo As String, anio As Integer) As Double
    Dim s As Integer
    If sexo = "Mujer" Then s = 1 Else s = 2
    TasaMortalidad = qBase(edad, s) * Exp(-lambda(edad, s) * (anio - ANIO_BASE))
    If TasaMortalidad > 1 Then TasaMortalidad = 1
End Function

' Probabilidad de que alguien de edad 'edad' viva t años más: l(edad + t) / l(edad)
Private Function ProbVivir(l() As Double, edad As Double, t As Double) As Double
    ProbVivir = LEdad(l, edad + t) / LEdad(l, edad)
End Function

' l en una edad con decimales, con distribución uniforme de fallecimientos en el año:
' l(a + f) = l(a) - f * (l(a) - l(a + 1)),  0 <= f < 1
Private Function LEdad(l() As Double, edad As Double) As Double
    Dim a As Integer, f As Double
    If edad >= OMEGA + 1 Then Exit Function          ' fuera de la tabla: nadie vive
    a = Int(edad)
    f = edad - a
    LEdad = l(a) - f * (l(a) - l(a + 1))
End Function

' Copia la tabla elegida de la hoja "Tablas PER2020" (las q vienen en tanto por mil)
Private Sub CargarTabla(d As DatosRenta)
    Dim datos As Variant, edad As Integer, col As Integer

    datos = ThisWorkbook.Worksheets("Tablas PER2020").Range("TablasPER").Value
    col = 2 + 4 * (d.tabla - 1)      ' q mujer, lambda mujer, q hombre, lambda hombre
    For edad = 0 To OMEGA
        qBase(edad, 1) = datos(edad + 1, col) / 1000
        lambda(edad, 1) = datos(edad + 1, col + 1)
        qBase(edad, 2) = datos(edad + 1, col + 2) / 1000
        lambda(edad, 2) = datos(edad + 1, col + 3)
    Next edad
End Sub

Private Function EsTemporal(tipo As Integer) As Boolean
    EsTemporal = (tipo = TEMPORAL Or tipo = TEMPORAL_CONJUNTA Or tipo = TEMPORAL_ULTIMO)
End Function


'--------------------------------------------------------------------------
'  LECTURA DE LOS DATOS
'--------------------------------------------------------------------------

' Lee y comprueba los datos. Si falta algo avisa, marca la celda y devuelve False.
Private Function LeerDatos(d As DatosRenta) As Boolean
    Dim hc As Worksheet, pos As Variant, i As Double, anio As Double
    Set hc = ThisWorkbook.Worksheets("Calculadora")

    pos = Application.Match(hc.Range("RentaElegida").Value, Lista("ListaRentas"), 0)
    If IsError(pos) Then Aviso "Elige en la lista la renta que quieres calcular.", "RentaElegida": Exit Function
    d.tipo = pos

    If Not LeerNumero("EdadX", 0, OMEGA, d.x) Then Aviso "La edad de x debe estar entre 0 y 120 años.", "EdadX": Exit Function
    d.sexoX = hc.Range("SexoX").Value
    If d.sexoX <> "Hombre" And d.sexoX <> "Mujer" Then Aviso "Indica el sexo de x.", "SexoX": Exit Function

    ' y solo es obligatoria en las rentas de dos vidas; si está bien se usa también en la tabla de las siete
    d.sexoY = hc.Range("SexoY").Value
    d.hayY = LeerNumero("EdadY", 0, OMEGA, d.y) And (d.sexoY = "Hombre" Or d.sexoY = "Mujer")
    If d.tipo >= CONJUNTA And Not d.hayY Then Aviso "Es una renta de dos vidas: indica la edad (0 a 120) y el sexo de y.", "EdadY": Exit Function

    Select Case hc.Range("Frecuencia").Value
        Case "Anual":      d.m = 1
        Case "Semestral":  d.m = 2
        Case "Trimestral": d.m = 4
        Case "Mensual":    d.m = 12
        Case Else: Aviso "Elige la frecuencia de los pagos.", "Frecuencia": Exit Function
    End Select

    ' n solo es obligatoria en las temporales, y n*m tiene que ser un número entero de pagos
    d.hayN = LeerNumero("Duracion", 0.0001, 200, d.n)
    If d.hayN Then d.hayN = (Abs(d.n * d.m - Round(d.n * d.m)) < 0.000001)
    If EsTemporal(d.tipo) And Not d.hayN Then Aviso "La duración n debe ser positiva y dar un número entero de pagos " & _
        "(con pagos trimestrales vale n = 10,25; n = 10,1 no).", "Duracion": Exit Function

    d.prepagable = (hc.Range("MomentoPago").Value = "Prepagable")

    ' Tipo de interés de cada subperiodo
    If Not LeerNumero("Interes", -0.5, 1, i) Then Aviso "Escribe el tipo de interés anual (por ejemplo, 4 %).", "Interes": Exit Function
    If hc.Range("TipoInteres").Value = "Nominal" Then
        d.iSub = i / d.m                     ' nominal i(m):  i_m = i(m) / m
    Else
        d.iSub = (1 + i) ^ (1 / d.m) - 1     ' efectivo i:    (1 + i_m)^m = 1 + i
    End If

    If Not LeerNumero("Cuantia", 0, 1E+15, d.cuantia) Then Aviso "Escribe la cuantía anual de la renta.", "Cuantia": Exit Function

    pos = Application.Match(hc.Range("Tabla").Value, Lista("ListaTablas"), 0)
    If IsError(pos) Then Aviso "Elige la tabla de mortalidad.", "Tabla": Exit Function
    d.tabla = pos
    If Not LeerNumero("AnioTabla", 2000, 2100, anio) Then Aviso "El año de la tabla debe estar entre 2000 y 2100.", "AnioTabla": Exit Function
    d.anio = Int(anio)
    d.generacional = (hc.Range("UsoTabla").Value = "Generacional")

    LeerDatos = True
End Function

' Lee un número de la hoja y comprueba que está entre minimo y maximo
Private Function LeerNumero(nombre As String, minimo As Double, maximo As Double, valor As Double) As Boolean
    Dim c As Range
    Set c = ThisWorkbook.Worksheets("Calculadora").Range(nombre)
    If IsEmpty(c.Value) Or Not IsNumeric(c.Value) Then Exit Function
    If CDbl(c.Value) < minimo Or CDbl(c.Value) > maximo Then Exit Function
    valor = CDbl(c.Value)
    LeerNumero = True
End Function

Private Function Lista(nombre As String) As Range
    Set Lista = ThisWorkbook.Names(nombre).RefersToRange
End Function

Private Sub Aviso(mensaje As String, celda As String)
    MsgBox mensaje, vbExclamation, "Revisa los datos"
    ThisWorkbook.Worksheets("Calculadora").Activate
    ThisWorkbook.Worksheets("Calculadora").Range(celda).Select
End Sub


'--------------------------------------------------------------------------
'  RESULTADOS EN LAS HOJAS
'--------------------------------------------------------------------------

' Pago a pago de la renta calculada
Private Sub EscribirFlujos(d As DatosRenta)
    Dim hf As Worksheet
    Set hf = ThisWorkbook.Worksheets("Flujos")

    With hf.Range("FlujosInicio").Resize(MAX_FILAS, 10)
        .ClearContents
        .Borders.LineStyle = xlNone
    End With
    hf.Range("FlujosDescripcion").Value = Descripcion(d)
    If nFlujos = 0 Then Exit Sub

    With hf.Range("FlujosInicio").Resize(nFlujos, 10)
        .Value = flujos
        .Borders.LineStyle = xlContinuous
        .Borders.Color = RGB(217, 217, 217)
    End With
End Sub

' Las siete rentas con los mismos datos y las comprobaciones de clase
Private Sub RellenarSieteRentas(d As DatosRenta)
    Dim hc As Worksheet, e As DatosRenta, r As Integer
    Dim pre(1 To 7) As Double, pos(1 To 7) As Double, ay As Double

    Set hc = ThisWorkbook.Worksheets("Calculadora")
    e = d
    For r = 1 To 7
        e.tipo = r
        If (r >= CONJUNTA And Not d.hayY) Or (EsTemporal(r) And Not d.hayN) Then
            hc.Range("SietePre").Cells(r).Value = "-"          ' faltan los datos de y o la n
            hc.Range("SietePos").Cells(r).Value = "-"
            hc.Range("SieteCuantia").Cells(r).Value = "-"
        Else
            e.prepagable = True:  pre(r) = ValorRenta(e)
            e.prepagable = False: pos(r) = ValorRenta(e)
            hc.Range("SietePre").Cells(r).Value = pre(r)
            hc.Range("SietePos").Cells(r).Value = pos(r)
            hc.Range("SieteCuantia").Cells(r).Value = IIf(d.prepagable, pre(r), pos(r)) * d.cuantia
        End If
    Next r

    ' Relaciones de clase: ä(último superv.) = äx + äy - äxy ;  ä(x|y) = äy - äxy ;  äx - ax = 1/m
    If d.hayY Then
        e = d
        e.tipo = VITALICIA: e.prepagable = True
        e.x = d.y: e.sexoX = d.sexoY                           ' vitalicia de y
        ay = ValorRenta(e)
        Comprobar 1, pre(ULTIMO_SUPERVIVIENTE) - (pre(VITALICIA) + ay - pre(CONJUNTA)), 0
        Comprobar 2, pre(REVERSIBLE) - (ay - pre(CONJUNTA)), 0
    Else
        hc.Range("CompValor").Cells(1).Resize(2).Value = "-"
        hc.Range("CompEstado").Cells(1).Resize(2).Value = "-"
    End If
    Comprobar 3, pre(VITALICIA) - pos(VITALICIA), 1 / d.m
End Sub

Private Sub Comprobar(fila As Integer, valor As Double, esperado As Double)
    With ThisWorkbook.Worksheets("Calculadora")
        .Range("CompValor").Cells(fila).Value = valor
        If Abs(valor - esperado) < 0.000000001 Then
            .Range("CompEstado").Cells(fila).Value = "Correcto"
        Else
            .Range("CompEstado").Cells(fila).Value = "Revisar"
        End If
    End With
End Sub

' Frase que resume la renta calculada
Private Function Descripcion(d As DatosRenta) As String
    Dim s As String
    s = Lista("ListaRentas").Cells(d.tipo).Value & ", " & IIf(d.prepagable, "prepagable", "pospagable") & _
        ", con " & d.m & " pago" & IIf(d.m = 1, "", "s") & " al año de 1/" & d.m & ". " & _
        "x: " & Num(d.x) & " años (" & LCase(d.sexoX) & ")"
    If d.tipo >= CONJUNTA Then s = s & "; y: " & Num(d.y) & " años (" & LCase(d.sexoY) & ")"
    If EsTemporal(d.tipo) Then s = s & "; n = " & Num(d.n) & " años"
    s = s & ". Interés de cada subperiodo i_m = " & Format(d.iSub, "0.0000%") & ". " & _
        Lista("ListaTablas").Cells(d.tabla).Value & ", año " & d.anio & _
        IIf(d.generacional, " (generacional)", " (fijo)") & "."
    Descripcion = s
End Function

Private Function Num(v As Double) As String
    If v = Int(v) Then Num = CStr(v) Else Num = Format(v, "0.00")
End Function

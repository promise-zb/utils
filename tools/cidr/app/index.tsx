import { useRef, useState, type ComponentRef } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import {
  cidrFromParts,
  compareCovers,
  coverMessage,
  emptyParts,
  netMessage,
  netSideOf,
  numberChoices,
  octetText,
  partKey,
  partsFromCidr,
  prefixText,
  saveHistory,
  type CidrParts,
} from '../src/index'

interface CidrFieldProps {
  label: string
  action: string
  history: string[]
  keep?: boolean
  onCommit: (cidr: string) => void
}

const names = ['第一段', '第二段', '第三段', '第四段', '前缀']
const octetOptions = numberChoices(255)
const prefixOptions = numberChoices(32)

function CidrField({ label, action, history, keep = false, onCommit }: CidrFieldProps) {
  const [parts, setParts] = useState<CidrParts>(emptyParts)
  const [menu, setMenu] = useState<number | null>(null)
  const [hint, setHint] = useState('')
  const inputs = useRef<Array<ComponentRef<typeof TextInput> | null>>([])
  const cidr = cidrFromParts(parts)
  const side = cidr ? netSideOf(cidr) : null
  const ready = cidr !== null

  function commit() {
    const cidr = cidrFromParts(parts)
    if (!cidr) {
      setHint('四段填 0 到 255，前缀填 0 到 32')
      return
    }
    setHint('')
    onCommit(cidr)
    setParts(keep ? (partsFromCidr(cidr) ?? emptyParts) : emptyParts)
  }

  function pick(value: string) {
    const next = partsFromCidr(value)
    if (!next) return
    setHint('')
    setParts(next)
    setMenu(null)
  }

  function choose(index: number, value: string) {
    const key = partKey(index)
    setParts((current) => ({ ...current, [key]: value }))
    setHint('')
    setMenu(null)
    if (index < 4) inputs.current[index + 1]?.focus()
  }

  function edit(index: number, raw: string) {
    const key = partKey(index)
    const dotted = raw.includes('.')
    const digits = raw.replace(/\D/g, '')
    const text = index < 4 ? octetText(raw) : prefixText(raw)
    setParts((current) => ({ ...current, [key]: text }))
    setHint('')
    const limit = index < 4 ? 3 : 2
    if (index < 4 && (dotted || digits.length >= limit)) inputs.current[index + 1]?.focus()
  }

  return (
    <View style={styles.entry}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.boxes}>
        {[0, 1, 2, 3].map((index) => (
          <View key={names[index]} style={styles.piece}>
            {index > 0 ? <Text style={styles.sep}>.</Text> : null}
            <View style={styles.combo}>
              <TextInput
                ref={(node) => {
                  inputs.current[index] = node
                }}
                accessibilityLabel={names[index]}
                keyboardType="number-pad"
                value={parts[partKey(index)]}
                style={styles.box}
                onChangeText={(value) => edit(index, value)}
                onKeyPress={({ nativeEvent }) => {
                  if (
                    nativeEvent.key === 'Backspace' &&
                    parts[partKey(index)] === '' &&
                    index > 0
                  ) {
                    inputs.current[index - 1]?.focus()
                  }
                }}
              />
              <Pressable
                accessibilityLabel={`选择${names[index]}`}
                onPress={() => setMenu((current) => (current === index ? null : index))}
              >
                <Text style={styles.caret}>▾</Text>
              </Pressable>
              {menu === index ? (
                <ScrollView style={styles.drop} nestedScrollEnabled>
                  {octetOptions.map((item) => (
                    <Pressable key={item} onPress={() => choose(index, item)}>
                      <Text style={styles.dropItem}>{item}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </View>
          </View>
        ))}
        <Text style={styles.sep}>/</Text>
        <View style={styles.combo}>
          <TextInput
            ref={(node) => {
              inputs.current[4] = node
            }}
            accessibilityLabel={names[4]}
            keyboardType="number-pad"
            value={parts.prefix}
            style={[styles.box, styles.prefix]}
            onChangeText={(value) => edit(4, value)}
            onSubmitEditing={commit}
          />
          <Pressable
            accessibilityLabel={`选择${names[4]}`}
            onPress={() => setMenu((current) => (current === 4 ? null : 4))}
          >
            <Text style={styles.caret}>▾</Text>
          </Pressable>
          {menu === 4 ? (
            <ScrollView style={styles.drop} nestedScrollEnabled>
              {prefixOptions.map((item) => (
                <Pressable key={item} onPress={() => choose(4, item)}>
                  <Text style={styles.dropItem}>{item}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>
      </View>
      <Pressable onPress={commit} disabled={!ready}>
        <Text style={[styles.confirm, !ready ? styles.confirmOff : null]}>{action}</Text>
      </Pressable>
      {side ? <Text style={[styles.net, styles[side]]}>{netMessage[side]}</Text> : null}
      <Pressable
        accessibilityLabel="选择已测网段"
        style={styles.filter}
        onPress={() => setMenu((current) => (current === -1 ? null : -1))}
      >
        <Text style={styles.filterMark}>{history.length > 0 ? '选择已测网段' : '暂无记录'}</Text>
      </Pressable>
      {menu === -1 ? (
        <View style={styles.menu}>
          {history.length > 0 ? (
            history.map((item) => (
              <Pressable key={item} onPress={() => pick(item)}>
                <Text style={styles.option}>{item}</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.empty}>还没有测过的网段</Text>
          )}
        </View>
      ) : null}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  )
}

export default function CidrScreen() {
  const [base, setBase] = useState('')
  const [others, setOthers] = useState<string[]>([])
  const [history, setHistory] = useState<string[]>([])
  const rows = compareCovers(base, others)

  function remember(cidr: string) {
    setHistory((list) => saveHistory(list, cidr))
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={styles.desc}>
        先确定基准网段，再加入要对比的网段。每段可以手填，也可以下拉选择。
      </Text>
      <CidrField
        label="基准"
        action="确定"
        history={history}
        keep
        onCommit={(cidr) => {
          setBase(cidr)
          remember(cidr)
        }}
      />
      {base ? (
        <CidrField
          label="对比"
          action="加入对比"
          history={history}
          onCommit={(cidr) => {
            setOthers((list) => (list.includes(cidr) ? list : [...list, cidr]))
            remember(cidr)
          }}
        />
      ) : null}
      {rows.map((row) => {
        const side = netSideOf(row.cidr)
        return (
          <View key={row.cidr} style={styles.row}>
            <Text style={styles.cidr}>{row.cidr}</Text>
            {side ? <Text style={[styles.net, styles[side]]}>{netMessage[side]}</Text> : null}
            <Text style={styles[row.status]}>{coverMessage[row.status]}</Text>
            <Pressable
              onPress={() => setOthers((list) => list.filter((item) => item !== row.cidr))}
            >
              <Text>移除</Text>
            </Pressable>
          </View>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, backgroundColor: '#f5f6f8' },
  desc: { color: '#666' },
  entry: { gap: 8 },
  label: { color: '#667085' },
  boxes: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  piece: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sep: { color: '#98a2b3' },
  combo: { position: 'relative' },
  box: {
    width: 64,
    height: 40,
    paddingRight: 14,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    borderRadius: 6,
    backgroundColor: '#fff',
    textAlign: 'center',
  },
  caret: { position: 'absolute', right: 4, top: 10, color: '#667085' },
  drop: {
    position: 'absolute',
    top: 42,
    left: 0,
    zIndex: 3,
    width: 72,
    maxHeight: 180,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    borderRadius: 6,
    backgroundColor: '#fff',
  },
  dropItem: { paddingVertical: 6, textAlign: 'center' },
  prefix: { width: 72 },
  confirm: { color: '#e11d48', fontSize: 16 },
  confirmOff: { color: '#f0a3b0' },
  net: {
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 999,
    fontSize: 12,
  },
  internal: { backgroundColor: '#ecfdf3', color: '#067647' },
  external: { backgroundColor: '#eff4ff', borderColor: '#b2ccff', color: '#175cd3' },
  mixed: { backgroundColor: '#f8f9fb', borderColor: '#d0d5dd', color: '#344054' },
  filter: {
    alignSelf: 'flex-start',
    height: 36,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    borderRadius: 6,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  filterMark: { color: '#667085' },
  menu: {
    borderWidth: 1,
    borderColor: '#d0d5dd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  option: { paddingHorizontal: 10, paddingVertical: 8, fontFamily: 'Menlo' },
  empty: { padding: 10, color: '#98a2b3' },
  hint: { color: '#c2410c' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  cidr: { flex: 1, fontFamily: 'Menlo' },
  same: { color: '#1677ff' },
  covers: { color: '#1677ff' },
  covered: { color: '#0f766e' },
  overlap: { color: '#666' },
  apart: { color: '#666' },
})

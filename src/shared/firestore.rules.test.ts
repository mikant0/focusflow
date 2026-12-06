/// <reference types="node" />
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, setLogLevel } from 'firebase/firestore';

const PROJECT_ID = 'focusflow-7fe5f';
const EMULATOR_HOST = '127.0.0.1';
const EMULATOR_PORT = 8080;

describe('T08 - Firestore güvenlik kuralları ve kullanıcı izolasyonu', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    setLogLevel('error');
    const rules = fs.readFileSync(
      path.resolve(__dirname, '../../firestore.rules'),
      'utf8'
    );
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host: EMULATOR_HOST,
        port: EMULATOR_PORT,
        rules,
      },
    });
  });

  afterEach(async () => {
    if (testEnv) {
      await testEnv.clearFirestore();
    }
  });

  afterAll(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  it('A kullanıcısı kendi verisine okuyup yazabilir, B kullanıcısının verisine erişemez', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'users/userB/tasks/task1'), {
        title: 'B kullanıcısının gizli görevi',
        done: false,
      });
    });

    const userADb = testEnv.authenticatedContext('userA').firestore();
    const unauthDb = testEnv.unauthenticatedContext().firestore();

    // A kullanıcısı kendi görevini yazıp okuyabilir
    await assertSucceeds(
      setDoc(doc(userADb, 'users/userA/tasks/task1'), {
        title: 'A kullanıcısının görevi',
        done: false,
      })
    );
    await assertSucceeds(getDoc(doc(userADb, 'users/userA/tasks/task1')));

    // T08: A kullanıcısı B kullanıcısının kaydını okuyamaz ve yazamaz
    await assertFails(getDoc(doc(userADb, 'users/userB/tasks/task1')));
    await assertFails(
      setDoc(doc(userADb, 'users/userB/tasks/task2'), {
        title: 'Yetkisiz ekleme',
        done: false,
      })
    );

    // Giriş yapmamış kullanıcı erişemez
    await assertFails(getDoc(doc(unauthDb, 'users/userB/tasks/task1')));
  });

  it('FR-02: 100 karakterden uzun veya boş görev başlığı reddedilir', async () => {
    const userADb = testEnv.authenticatedContext('userA').firestore();

    await assertSucceeds(
      setDoc(doc(userADb, 'users/userA/tasks/maxLengthTitle'), {
        title: 'a'.repeat(100),
        done: false,
      })
    );

    await assertFails(
      setDoc(doc(userADb, 'users/userA/tasks/emptyTitle'), {
        title: '',
        done: false,
      })
    );

    await assertFails(
      setDoc(doc(userADb, 'users/userA/tasks/tooLongTitle'), {
        title: 'a'.repeat(101),
        done: false,
      })
    );
  });
});
